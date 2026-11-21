#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const cliDir = path.resolve(__dirname, "..");
const appDir = path.resolve(cliDir, "..");
const rootDir = path.resolve(appDir, "..");
const cliAppDir = path.join(cliDir, "app");
const buildHomeDir = path.join(cliDir, ".build-home");
const buildDistDirName = ".next-cli-build";
const buildDistDir = path.join(appDir, buildDistDirName);

// Exclude patterns for files/folders we don't want to copy
const EXCLUDE_PATTERNS = [
  "@img",           // Sharp image processing (not needed with unoptimized images)
  "sharp",          // Sharp core lib (not needed with unoptimized images)
  "detect-libc",    // Sharp dependency
  ".env",           // Environment files
  ".env.local",
  ".env.*.local",
  "*.log",          // Log files
  "tmp",            // Temp files
  ".DS_Store",      // macOS files
];

function shouldExclude(name) {
  return EXCLUDE_PATTERNS.some(pattern => {
    if (pattern.includes("*")) {
      const regex = new RegExp("^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
      return regex.test(name);
    }
    return name === pattern;
  });
}

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`Warning: Source ${src} does not exist`);
    return;
  }
  
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    if (shouldExclude(entry.name)) {
      continue;
    }

    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    // Skip broken symlinks (common in workspace setups)
    try {
      fs.accessSync(srcPath);
    } catch {
      continue;
    }

    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else if (entry.isSymbolicLink()) {
      // Resolve and copy target (avoid linking outside bundle)
      try {
        const real = fs.realpathSync(srcPath);
        if (fs.statSync(real).isDirectory()) {
          copyRecursive(real, destPath);
        } else {
          fs.copyFileSync(real, destPath);
        }
      } catch {}
    } else {
      try {
        fs.copyFileSync(srcPath, destPath);
      } catch {}
    }
  }
}

console.log("📦 Building One CLI package with Next.js...\n");

fs.mkdirSync(buildHomeDir, { recursive: true });
fs.mkdirSync(path.join(buildHomeDir, "AppData", "Roaming"), { recursive: true });
fs.mkdirSync(path.join(buildHomeDir, "AppData", "Local"), { recursive: true });

// Step 0: Sync version from app/cli/package.json to app/package.json
console.log("0️⃣  Syncing version to app/package.json...");
const cliPkg = JSON.parse(fs.readFileSync(path.join(cliDir, "package.json"), "utf8"));
const appPkgPath = path.join(appDir, "package.json");
const appPkg = JSON.parse(fs.readFileSync(appPkgPath, "utf8"));
if (appPkg.version !== cliPkg.version) {
  appPkg.version = cliPkg.version;
  fs.writeFileSync(appPkgPath, JSON.stringify(appPkg, null, 2) + "\n");
  console.log(`✅ Version synced: ${cliPkg.version}\n`);
} else {
  console.log(`✅ Version already synced: ${cliPkg.version}\n`);
}

// Step 0b: Ensure better-sqlite3 is available during Next.js build so betterSqliteAdapter.js
// can be properly bundled. The native module will be stripped from the final bundle
// and installed at runtime in ~/.One/runtime.
console.log("0️⃣ b Ensuring better-sqlite3 for build...");
const betterSqliteSrc = [
  path.join(appDir, "node_modules", "better-sqlite3"),
  path.join(rootDir, "node_modules", "better-sqlite3"),
].find(p => fs.existsSync(p));
if (!betterSqliteSrc) {
  console.warn("⚠️  better-sqlite3 not found locally — attempting npm install...");
  try {
    execSync("npm install better-sqlite3 --no-audit --no-fund --prefer-online", {
      stdio: "inherit",
      cwd: appDir,
    });
    console.log("✅ better-sqlite3 installed\n");
  } catch (e) {
    console.warn("⚠️  better-sqlite3 install failed — build will proceed but adapter may not be bundled\n");
  }
} else {
  console.log("✅ better-sqlite3 already available\n");
}

// Step 1: Build app with Next.js (workspace tracing root → traced node_modules in standalone).
console.log("1️⃣  Building Next.js app...");
try {
  execSync("npm run build", {
    stdio: "inherit",
    cwd: appDir,
    env: {
      ...process.env,
      HOME: buildHomeDir,
      USERPROFILE: buildHomeDir,
      APPDATA: path.join(buildHomeDir, "AppData", "Roaming"),
      LOCALAPPDATA: path.join(buildHomeDir, "AppData", "Local"),
      NEXT_DIST_DIR: buildDistDirName,
      NEXT_TRACING_ROOT_MODE: "workspace",
    }
  });
  console.log("✅ Next.js build completed\n");
} catch (error) {
  console.error("❌ Next.js build failed");
  process.exit(1);
}

// Step 2: Clean old app/cli/app if exists
console.log("2️⃣  Cleaning old app/cli/app...");
if (fs.existsSync(cliAppDir)) {
  fs.rmSync(cliAppDir, { recursive: true, force: true });
}
console.log("✅ Cleaned\n");

// Step 3: Copy Next.js standalone build to app/cli/app.
// Newer Next.js standalone output writes server.js/package.json plus .next/, src/, and
// node_modules/ directly under .next/standalone. When outputFileTracingRoot is set to a
// workspace parent (NEXT_TRACING_ROOT_MODE=workspace), Next.js nests the standalone tree
// under <repoFolderName>/ to preserve the relative path from the tracing root.
console.log("3️⃣  Copying Next.js standalone build to app/cli/app...");
const standaloneRoot = path.join(appDir, ".next", "standalone");
const standaloneRootResolved = path.join(buildDistDir, "standalone");
const standaloneRootToUse = fs.existsSync(standaloneRootResolved) ? standaloneRootResolved : standaloneRoot;

// Locate the directory containing server.js. It may be:
//   1) standaloneRoot/server.js              (default tracing root)
//   2) standaloneRoot/app/server.js          (legacy nested-app layout)
//   3) standaloneRoot/<repoName>/server.js   (workspace tracing root, current setup)
function findServerJsDir(root, maxDepth = 3) {
  if (!fs.existsSync(root)) return null;
  if (fs.existsSync(path.join(root, "server.js"))) return root;
  if (maxDepth <= 0) return null;
  let entries;
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name === "node_modules") continue;
    const found = findServerJsDir(path.join(root, entry.name), maxDepth - 1);
    if (found) return found;
  }
  return null;
}

const standaloneApp = findServerJsDir(standaloneRootToUse);
if (!standaloneApp) {
  console.error("❌ Next.js standalone build not found under .next/standalone");
  console.error(`Searched under: ${standaloneRootToUse}`);
  if (fs.existsSync(standaloneRootToUse)) {
    try {
      const top = fs.readdirSync(standaloneRootToUse);
      console.error(`Top-level entries: ${top.join(", ")}`);
    } catch {}
  }
  process.exit(1);
}
console.log(`   Found standalone server at: ${path.relative(appDir, standaloneApp) || "."}`);
copyRecursive(standaloneApp, cliAppDir);

// Older nested-app layout stores traced node_modules at standalone root.
const standaloneNodeModules = path.join(standaloneRootToUse, "node_modules");
if (standaloneApp !== standaloneRootToUse && fs.existsSync(standaloneNodeModules)) {
  copyRecursive(standaloneNodeModules, path.join(cliAppDir, "node_modules"));
}
console.log("✅ Copied standalone build\n");

// Step 3a: Copy custom server (injects real socket IP, strips spoofable XFF).
const customServerSrc = path.join(appDir, "custom-server.js");
if (fs.existsSync(customServerSrc)) {
  fs.copyFileSync(customServerSrc, path.join(cliAppDir, "custom-server.js"));
  console.log("✅ Copied custom-server.js\n");
} else {
  console.warn("⚠️  custom-server.js not found — server will run without real-IP injection\n");
}

// Step 3b: Ensure sql.js (pure JS fallback) bundled in app/cli/app/node_modules.
// Strip better-sqlite3 (native) — it lives in ~/.One/runtime to avoid
// Windows EBUSY during global CLI updates. node:sqlite (Node ≥22.5) is also
// available as a no-install middle tier.
console.log("3️⃣ b Configuring SQLite drivers...");
function ensureModuleInBundle(pkg, requiredFiles = ["package.json"]) {
  const dest = path.join(cliAppDir, "node_modules", pkg);
  const candidates = [
    path.join(appDir, "node_modules", pkg),
    path.join(rootDir, "node_modules", pkg),
  ];
  const hasFile = (base, file) => {
    const filePath = path.join(base, file);
    return fs.existsSync(filePath) && fs.statSync(filePath).size > 0;
  };

  // standalone 可能只追踪到 JS 入口而漏掉 WASM，必须逐文件校验并补拷。
  for (const file of requiredFiles) {
    if (hasFile(dest, file)) continue;
    const src = candidates.find((candidate) => hasFile(candidate, file));
    if (!src) {
      throw new Error(`Required ${pkg} runtime file not found locally: ${file}`);
    }
    const destFile = path.join(dest, file);
    fs.mkdirSync(path.dirname(destFile), { recursive: true });
    fs.copyFileSync(path.join(src, file), destFile);
    console.log(`✅ Bundled ${pkg}/${file}`);
  }

  const missingFiles = requiredFiles.filter((file) => !hasFile(dest, file));
  if (missingFiles.length > 0) {
    throw new Error(`Incomplete ${pkg} runtime: ${missingFiles.join(", ")}`);
  }
  console.log(`✅ ${pkg} runtime complete`);
}
ensureModuleInBundle("sql.js", [
  "package.json",
  "dist/sql-wasm.js",
  "dist/sql-wasm.wasm",
]);
const betterDir = path.join(cliAppDir, "node_modules", "better-sqlite3");
if (fs.existsSync(betterDir)) {
  fs.rmSync(betterDir, { recursive: true, force: true });
  console.log("✅ Stripped better-sqlite3 (lives in ~/.One/runtime)");
}
console.log("");

// Step 4: Copy static files
console.log("4️⃣  Copying static files...");
const staticSrc = path.join(appDir, ".next", "static");
const staticSrcResolved = path.join(buildDistDir, "static");
const staticDest = path.join(cliAppDir, buildDistDirName, "static");
if (fs.existsSync(staticSrcResolved) || fs.existsSync(staticSrc)) {
  copyRecursive(fs.existsSync(staticSrcResolved) ? staticSrcResolved : staticSrc, staticDest);
  console.log("✅ Copied static files\n");
} else {
  console.log("⏭️  No static files found\n");
}

// Step 4b: Copy Next.js build metadata that standalone mode DOES NOT include
// by default. Without these (BUILD_ID, manifests, server/), `next start`
// errors out with "Could not find a production build in the './.next-cli-build' directory".
console.log("4️⃣ b Copying Next.js build metadata (BUILD_ID, manifests, server/)...");
const metadataItems = [
  "BUILD_ID",
  "required-server-files.json",
  "prerender-manifest.json",
  "routes-manifest.json",
  "app-build-manifest.json",
  "build-manifest.json",
  "react-loadable-manifest.json",
  "images-manifest.json",
  "app-path-routes-manifest.json",
  "functions-config-manifest.json",
  "next-minimal-server.js.nft.json",
  "next-server.js.nft.json",
  "package.json",
  "server",
];
const metaSrcRoot = fs.existsSync(buildDistDir) ? buildDistDir : path.join(appDir, ".next");
const metaDestRoot = path.join(cliAppDir, buildDistDirName);
fs.mkdirSync(metaDestRoot, { recursive: true });
let copiedMeta = 0;
for (const item of metadataItems) {
  const src = path.join(metaSrcRoot, item);
  const dest = path.join(metaDestRoot, item);
  if (!fs.existsSync(src)) continue;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    copyRecursive(src, dest);
  } else {
    if (fs.existsSync(dest)) continue; // never overwrite standalone's own files
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  copiedMeta++;
  console.log(`   ✓ ${item}`);
}
console.log(`✅ Copied ${copiedMeta} metadata items\n`);

// Step 4c: Self-check — fail fast if BUILD_ID is missing, since Next.js server
// will refuse to start without it.
const buildIdPath = path.join(cliAppDir, buildDistDirName, "BUILD_ID");
if (!fs.existsSync(buildIdPath)) {
  console.error(`❌ CRITICAL: ${buildIdPath} not found after copy.`);
  console.error(`   Server will fail with "Could not find a production build".`);
  console.error(`   Checked source: ${path.join(metaSrcRoot, "BUILD_ID")} exists? ${fs.existsSync(path.join(metaSrcRoot, "BUILD_ID"))}`);
  process.exit(1);
}
console.log(`✅ Verified BUILD_ID exists at ${path.relative(cliDir, buildIdPath)}\n`);

// Step 5: Copy public folder if exists
console.log("5️⃣  Copying public folder...");
const publicSrc = path.join(appDir, "public");
const publicDest = path.join(cliAppDir, "public");
if (fs.existsSync(publicSrc)) {
  copyRecursive(publicSrc, publicDest);
  console.log("✅ Copied public folder\n");
} else {
  console.log("⏭️  No public folder found\n");
}

// Step 6: Copy vendor-chunks (required for production)
console.log("6️⃣  Copying vendor-chunks...");
const vendorChunksSrc = path.join(appDir, ".next", "server", "vendor-chunks");
const vendorChunksSrcResolved = path.join(buildDistDir, "server", "vendor-chunks");
const vendorChunksDest = path.join(cliAppDir, buildDistDirName, "server", "vendor-chunks");
if (fs.existsSync(vendorChunksSrcResolved) || fs.existsSync(vendorChunksSrc)) {
  copyRecursive(fs.existsSync(vendorChunksSrcResolved) ? vendorChunksSrcResolved : vendorChunksSrc, vendorChunksDest);
  console.log("✅ Copied vendor-chunks\n");
} else {
  console.log("⏭️  No vendor-chunks found\n");
}

// Step 7: Copy MITM server files (not bundled by Next.js standalone)
console.log("7️⃣  Copying MITM server files...");
const mitmSrc = path.join(appDir, "src", "mitm");
const mitmDest = path.join(cliAppDir, "src", "mitm");
if (fs.existsSync(mitmSrc)) {
  copyRecursive(mitmSrc, mitmDest);
  console.log("✅ Copied MITM files\n");
} else {
  console.log("⏭️  No MITM files found\n");
}

// Step 7b: Copy standalone updater (headless Node process for install progress)
console.log("7️⃣ b Copying updater files...");
const updaterSrc = path.join(appDir, "src", "lib", "updater");
const updaterDest = path.join(cliAppDir, "src", "lib", "updater");
if (fs.existsSync(updaterSrc)) {
  copyRecursive(updaterSrc, updaterDest);
  console.log("✅ Copied updater files\n");
} else {
  console.log("⏭️  No updater files found\n");
}

// Step 8: Build MITM server (config driven - see app/cli/scripts/buildMitm.js)
console.log("8️⃣  Building MITM server...");
try {
  execSync("node scripts/buildMitm.js", { stdio: "inherit", cwd: cliDir });
  console.log("✅ MITM server build completed\n");
} catch (error) {
  console.error("❌ MITM build failed");
  process.exit(1);
}

console.log("✨ CLI package build completed!");
console.log(`📁 Output: ${cliAppDir}`);

// Cross-platform size + file count summary so CI logs always show what shipped.
function statTree(root) {
  let totalSize = 0;
  let fileCount = 0;
  const stack = [root];
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const p = path.join(cur, e.name);
      try {
        if (e.isDirectory()) stack.push(p);
        else if (e.isFile()) { totalSize += fs.statSync(p).size; fileCount++; }
      } catch {}
    }
  }
  return { totalSize, fileCount };
}

function fmtMB(bytes) {
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

const stats = statTree(cliAppDir);
console.log(`📊 cli/app/        total: ${fmtMB(stats.totalSize)}  (${stats.fileCount} files)`);

// Break down by top-level subdirectory so size regressions are obvious.
try {
  const entries = fs.readdirSync(cliAppDir, { withFileTypes: true });
  const rows = [];
  for (const e of entries) {
    const p = path.join(cliAppDir, e.name);
    const s = e.isDirectory() ? statTree(p) : { totalSize: fs.statSync(p).size, fileCount: 1 };
    rows.push({ name: e.name, size: s.totalSize, count: s.fileCount });
  }
  rows.sort((a, b) => b.size - a.size);
  for (const r of rows) {
    console.log(`   ${r.name.padEnd(30)} ${fmtMB(r.size).padStart(12)}  (${r.count} files)`);
  }
} catch {}
