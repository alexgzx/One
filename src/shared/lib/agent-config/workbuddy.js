/**
 * WorkBuddy / CodeBuddy Agent 配置解析器
 *
 * WorkBuddy (workbuddy.ai) 和 CodeBuddy (codebuddy.cn) 共享同一种配置格式：
 *   models.json 包含 "models" 和 "availableModels" 两个数组
 *   每个 model 有 id, name, url, apiKey, vendor 等字段
 *
 * 配置文件位置：
 *   Windows: %USERPROFILE%\.workbuddy\models.json
 *           %USERPROFILE%\.codebuddy\models.json
 *           $APPDATA\CodeBuddy\models.json (IDE 版)
 *   macOS:   ~/.workbuddy/models.json
 *           ~/.codebuddy/models.json
 *   Linux:   ~/.workbuddy/models.json
 *           ~/.codebuddy/models.json
 *
 * 参考 magpie/internal/agent/codebuddy.go 和 workbuddy.go
 */

import fs from 'fs';
import path from 'path';
import os from 'os';

function homeDir() {
  return os.homedir();
}

function exists(p) {
  try { return fs.existsSync(p); } catch { return false; }
}

function backupPath(p) {
  return p + '.9router-backup';
}

function configPaths(agentId) {
  const home = homeDir();
  if (agentId === 'workbuddy') {
    return {
      configDir: path.join(home, '.workbuddy'),
      modelsFile: path.join(home, '.workbuddy', 'models.json'),
      settingsFile: path.join(home, '.workbuddy', 'settings.json'),
    };
  }
  if (agentId === 'codebuddy') {
    return {
      configDir: path.join(home, '.codebuddy'),
      modelsFile: path.join(home, '.codebuddy', 'models.json'),
      settingsFile: path.join(home, '.codebuddy', 'settings.json'),
      // CodeBuddy IDE 可能用 APPDATA 路径
      ideConfigDir: process.env.APPDATA ? path.join(process.env.APPDATA, 'CodeBuddy') : null,
    };
  }
  return {};
}

function detectWorkBuddy() {
  const paths = configPaths('workbuddy');
  return exists(paths.modelsFile) || exists(paths.settingsFile);
}

function detectCodeBuddy() {
  const paths = configPaths('codebuddy');
  if (exists(paths.modelsFile) || exists(paths.settingsFile)) return true;
  // IDE 版
  if (paths.ideConfigDir && exists(path.join(paths.ideConfigDir, 'models.json'))) return true;
  return false;
}

function readModels(modelsFile) {
  if (!exists(modelsFile)) return { models: [], availableModels: [] };
  try {
    const data = JSON.parse(fs.readFileSync(modelsFile, 'utf-8'));
    return {
      models: Array.isArray(data.models) ? data.models : [],
      availableModels: Array.isArray(data.availableModels) ? data.availableModels : [],
    };
  } catch {
    return { models: [], availableModels: [] };
  }
}

function writeModels(modelsFile, data) {
  // 备份原配置
  if (exists(modelsFile) && !exists(backupPath(modelsFile))) {
    fs.copyFileSync(modelsFile, backupPath(modelsFile));
  }
  fs.writeFileSync(modelsFile, JSON.stringify(data, null, 2), 'utf-8');
}

function readSettings(settingsFile) {
  if (!exists(settingsFile)) return {};
  try { return JSON.parse(fs.readFileSync(settingsFile, 'utf-8')); }
  catch { return {}; }
}

function writeSettings(settingsFile, data) {
  if (exists(settingsFile) && !exists(backupPath(settingsFile))) {
    fs.copyFileSync(settingsFile, backupPath(settingsFile));
  }
  fs.writeFileSync(settingsFile, JSON.stringify(data, null, 2), 'utf-8');
}

export function createWorkBuddyAgent() {
  return {
    id: 'workbuddy',
    name: 'WorkBuddy',
    icon: 'workbuddy',
    detect: detectWorkBuddy,
    configPaths: () => configPaths('workbuddy'),
    read() {
      const p = configPaths('workbuddy');
      return {
        ...readModels(p.modelsFile),
        settings: readSettings(p.settingsFile),
      };
    },
    write({ gatewayUrl, gatewayKey, modelId, modelName }) {
      const p = configPaths('workbuddy');
      const models = readModels(p.modelsFile);
      const gatewayPath = new URL(gatewayUrl).pathname;
      const baseUrl = new URL(gatewayUrl).origin;

      // 构造指向 9Router 的 model 条目
      const ourModel = {
        id: modelId,
        name: modelName || modelId,
        vendor: '9router',
        apiKey: gatewayKey || '9router',
        url: baseUrl,
        path: gatewayPath || '/v1/chat/completions',
        supportsToolCall: true,
        maxInputTokens: 128000,
        maxOutputTokens: 8192,
      };

      // 替换或添加
      const idx = models.models.findIndex(m => m.vendor === '9router');
      if (idx >= 0) {
        models.models[idx] = ourModel;
      } else {
        models.models.push(ourModel);
      }

      // availableModels 同步
      if (!models.availableModels.find(m => m.id === modelId)) {
        models.availableModels.push({ id: modelId, name: modelName || modelId, vendor: '9router' });
      }

      writeModels(p.modelsFile, models);
    },
    restore() {
      const p = configPaths('workbuddy');
      if (exists(backupPath(p.modelsFile))) {
        fs.copyFileSync(backupPath(p.modelsFile), p.modelsFile);
        fs.unlinkSync(backupPath(p.modelsFile));
      }
      if (exists(backupPath(p.settingsFile))) {
        fs.copyFileSync(backupPath(p.settingsFile), p.settingsFile);
        fs.unlinkSync(backupPath(p.settingsFile));
      }
    },
  };
}

export function createCodeBuddyAgent() {
  return {
    id: 'codebuddy',
    name: 'CodeBuddy',
    icon: 'codebuddy',
    detect: detectCodeBuddy,
    configPaths: () => configPaths('codebuddy'),
    read() {
      const p = configPaths('codebuddy');
      // CodeBuddy 可能用 IDE 路径
      let modelsFile = p.modelsFile;
      if (!exists(modelsFile) && p.ideConfigDir && exists(path.join(p.ideConfigDir, 'models.json'))) {
        modelsFile = path.join(p.ideConfigDir, 'models.json');
      }
      return {
        ...readModels(modelsFile),
        settings: readSettings(p.settingsFile),
        modelsFile,
      };
    },
    write({ gatewayUrl, gatewayKey, modelId, modelName }) {
      const p = configPaths('codebuddy');
      // CodeBuddy CLI 和 IDE 都可能有配置
      const targets = [p.modelsFile];
      if (p.ideConfigDir) {
        targets.push(path.join(p.ideConfigDir, 'models.json'));
      }

      const gatewayPath = new URL(gatewayUrl).pathname;
      const baseUrl = new URL(gatewayUrl).origin;

      const ourModel = {
        id: modelId,
        name: modelName || modelId,
        vendor: '9router',
        apiKey: gatewayKey || '9router',
        url: baseUrl,
        path: gatewayPath || '/v1/chat/completions',
        supportsToolCall: true,
        maxInputTokens: 128000,
        maxOutputTokens: 8192,
      };

      for (const modelsFile of targets) {
        // 确保目录存在
        fs.mkdirSync(path.dirname(modelsFile), { recursive: true });
        const models = readModels(modelsFile);
        const idx = models.models.findIndex(m => m.vendor === '9router');
        if (idx >= 0) {
          models.models[idx] = ourModel;
        } else {
          models.models.push(ourModel);
        }
        if (!models.availableModels.find(m => m.id === modelId)) {
          models.availableModels.push({ id: modelId, name: modelName || modelId, vendor: '9router' });
        }
        writeModels(modelsFile, models);
      }

      // 设置默认模型
      if (exists(p.settingsFile)) {
        const settings = readSettings(p.settingsFile);
        settings.model = modelId;
        writeSettings(p.settingsFile, settings);
      }
    },
    restore() {
      const p = configPaths('codebuddy');
      const targets = [p.modelsFile];
      if (p.ideConfigDir) targets.push(path.join(p.ideConfigDir, 'models.json'));
      for (const f of targets) {
        if (exists(backupPath(f))) {
          fs.copyFileSync(backupPath(f), f);
          fs.unlinkSync(backupPath(f));
        }
      }
      if (exists(backupPath(p.settingsFile))) {
        fs.copyFileSync(backupPath(p.settingsFile), p.settingsFile);
        fs.unlinkSync(backupPath(p.settingsFile));
      }
    },
  };
}
