/**
 * Agent Configuration Manager
 *
 * 自动扫描本机已安装的 AI Agent，读取/写入它们的模型配置，
 * 把配置指向 9Router 本地网关。
 *
 * 每个 Agent 解析器必须实现：
 *   - detect(): 检测 Agent 是否安装
 *   - read():   读取当前配置
 *   - write():  写入新配置（备份旧配置）
 *   - restore(): 从备份恢复
 *
 * 参考 magpie (https://github.com/yetone/magpie) 的 workbuddy/codebuddy 实现
 */

import { createWorkBuddyAgent, createCodeBuddyAgent } from './workbuddy.js';
import { createTraeAgent } from './trae.js';

export const agents = {};

// 注册所有支持的 Agent
registerAgent(createWorkBuddyAgent());
registerAgent(createCodeBuddyAgent());
registerAgent(createTraeAgent());

export function registerAgent(agent) {
  agents[agent.id] = agent;
}

export function getAgent(id) {
  return agents[id];
}

export function listAgents() {
  return Object.values(agents);
}

export function detectAll() {
  const results = {};
  for (const agent of Object.values(agents)) {
    try {
      results[agent.id] = {
        installed: agent.detect(),
        name: agent.name,
        icon: agent.icon,
        paths: agent.configPaths(),
      };
    } catch (e) {
      results[agent.id] = { installed: false, error: e.message };
    }
  }
  return results;
}
