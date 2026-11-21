/**
 * Trae Agent 配置解析器
 *
 * Trae (trae.ai) 是字节跳动推出的 AI IDE，基于 VSCode 内核。
 * Trae 的 AI 模型配置存储在 settings.json 中，格式与 VSCode 扩展类似。
 *
 * 配置文件位置（Trae IDE）：
 *   Windows: %APPDATA%\Trae\User\settings.json
 *   macOS:   ~/Library/Application Support/Trae/User/settings.json
 *   Linux:   ~/.config/Trae/User/settings.json
 *
 * Trae 的 AI 模型配置在 settings.json 中以 "trae.ai" 或 "ai" 为前缀的键下。
 * 模型配置包含：baseUrl, apiKey, model, provider 等字段。
 */

import fs from 'fs';
import path from 'path';
import os from 'os';

function homeDir() { return os.homedir(); }
function exists(p) { try { return fs.existsSync(p); } catch { return false; } }
function backupPath(p) { return p + '.9router-backup'; }

function configFile() {
  const home = homeDir();
  if (process.platform === 'win32') {
    const appdata = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    return path.join(appdata, 'Trae', 'User', 'settings.json');
  }
  if (process.platform === 'darwin') {
    return path.join(home, 'Library', 'Application Support', 'Trae', 'User', 'settings.json');
  }
  return path.join(home, '.config', 'Trae', 'User', 'settings.json');
}

function detectTrae() {
  return exists(configFile());
}

function readSettings() {
  const f = configFile();
  if (!exists(f)) return {};
  try { return JSON.parse(fs.readFileSync(f, 'utf-8')); }
  catch { return {}; }
}

function writeSettings(data) {
  const f = configFile();
  // 备份
  if (exists(f) && !exists(backupPath(f))) {
    fs.copyFileSync(f, backupPath(f));
  }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Trae settings.json 中可能存在的 AI 相关键
 * 注意：Trae 版本不同键名可能有差异，这里尽量覆盖已知键名
 */
const AI_KEY_PATTERNS = [
  // Trae IDE 内置 AI 配置
  /^trae\./,
  // 通用 AI 扩展配置
  /\.ai\./,
  /\.model\./,
  /\.apiKey$/i,
  /\.baseUrl$/i,
  /\.endpoint$/i,
];

function extractAISettings(settings) {
  const result = {};
  for (const [key, value] of Object.entries(settings)) {
    if (AI_KEY_PATTERNS.some(p => p.test(key))) {
      result[key] = value;
    }
  }
  return result;
}

function buildAISettingsPatch({ gatewayUrl, gatewayKey, modelId }) {
  /**
   * Trae 的 AI 模型配置键名。由于 Trae 是商业产品且版本迭代快，
   * 我们同时写入多个可能的键名，确保覆盖不同版本。
   */
  const patch = {};

  // 1. 最常见的 baseUrl + apiKey 格式
  patch['trae.ai.baseUrl'] = gatewayUrl;
  patch['trae.ai.apiKey'] = gatewayKey || '9router';
  patch['trae.ai.model'] = modelId;

  // 2. 通用 AI 键（与 VSCode AI 扩展兼容）
  patch['ai.baseUrl'] = gatewayUrl;
  patch['ai.apiKey'] = gatewayKey || '9router';
  patch['ai.model'] = modelId;

  // 3. provider 级配置
  patch['trae.ai.provider'] = 'custom';
  patch['trae.ai.customProvider'] = JSON.stringify({
    id: '9router',
    name: '9Router Gateway',
    baseUrl: gatewayUrl,
    apiKey: gatewayKey || '9router',
    model: modelId,
  });

  return patch;
}

export function createTraeAgent() {
  return {
    id: 'trae',
    name: 'Trae IDE',
    icon: 'trae',
    detect: detectTrae,
    configPaths: () => ({ settingsFile: configFile() }),
    read() {
      const settings = readSettings();
      return {
        settings,
        aiSettings: extractAISettings(settings),
        configFile: configFile(),
      };
    },
    write({ gatewayUrl, gatewayKey, modelId, modelName }) {
      const settings = readSettings();
      const patch = buildAISettingsPatch({ gatewayUrl, gatewayKey, modelId });
      const merged = { ...settings, ...patch };
      writeSettings(merged);
    },
    restore() {
      const f = configFile();
      if (exists(backupPath(f))) {
        fs.copyFileSync(backupPath(f), f);
        fs.unlinkSync(backupPath(f));
      }
    },
  };
}
