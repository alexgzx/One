"use client";

import { useState, useEffect } from "react";
import { Card, Button } from "@/shared/components";

/**
 * AgentConfigPanel — 把本机已安装的 AI Agent 自动指向 9Router 网关
 *
 * 参考 magpie 的 Agents 页面，简化为端点页面里的一个 Card。
 * 后端 API:
 *   GET  /api/agent/detect          → 列出所有 Agent 及其安装状态
 *   GET  /api/agent/[agentId]       → 读取当前 Agent 配置
 *   POST /api/agent/[agentId]       → 写入 9Router 网关配置（自动备份旧配置）
 *   DELETE /api/agent/[agentId]     → 从备份恢复原始配置
 */

const AGENT_META = {
  workbuddy:   { name: "WorkBuddy",   desc: "workbuddy.ai",     icon: "workspaces" },
  codebuddy:   { name: "CodeBuddy",   desc: "codebuddy.cn",     icon: "code" },
  trae:        { name: "Trae IDE",    desc: "trae.ai (字节跳动)", icon: "smart_toy" },
};

function StatusDot({ installed }) {
  return (
    <span className={cn(
      "inline-block size-1.5 rounded-full",
      installed
        ? "bg-green-500 shadow-[0_0_6px_2px_rgba(34,197,94,0.5)]"
        : "bg-text-subtle"
    )} />
  );
}

function cn(...args) { return args.filter(Boolean).join(" "); }

export default function AgentConfigPanel({ gatewayUrl, gatewayKey }) {
  const [agents, setAgents] = useState({});
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [targetModel, setTargetModel] = useState("");
  const [configuring, setConfiguring] = useState(null);
  const [restoring, setRestoring] = useState(null);
  const [toast, setToast] = useState(null);

  // Fixed production gateway URL
  const resolvedGatewayUrl = gatewayUrl || "http://localhost:20128/v1";

  // Detect agents + fetch combos on mount
  useEffect(() => {
    fetchDetect();
    fetchCombos();
  }, []);

  async function fetchCombos() {
    try {
      const res = await fetch("/api/combos", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        const llmCombos = (d.combos || []).filter((c) => !c.kind || c.kind === "llm");
        setCombos(llmCombos);
        if (llmCombos.length > 0) setTargetModel(llmCombos[0].name);
      }
    } catch (e) { console.error("Combos fetch failed:", e); }
  }

  async function fetchDetect() {
    setLoading(true);
    try {
      const res = await fetch("/api/agent/detect", { cache: "no-store" });
      const data = await res.json();
      if (data.ok) setAgents(data.agents);
    } catch (e) {
      console.error("Agent detect failed:", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfigure(agentId) {
    if (!resolvedGatewayUrl || !targetModel) {
      setToast({ type: "error", msg: "目标模型必填（请先在端点页面创建组合）" });
      return;
    }
    setConfiguring(agentId);
    try {
      const res = await fetch(`/api/agent/${agentId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gatewayUrl: resolvedGatewayUrl,
          gatewayKey: gatewayKey || "9router",
          modelId: targetModel,
          modelName: targetModel,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setToast({ type: "success", msg: `${AGENT_META[agentId]?.name || agentId} 已指向 9Router 网关 ✅` });
      } else {
        setToast({ type: "error", msg: data.error || "配置失败" });
      }
    } catch (e) {
      setToast({ type: "error", msg: e.message });
    } finally {
      setConfiguring(null);
      setTimeout(() => setToast(null), 3000);
    }
  }

  async function handleRestore(agentId) {
    setRestoring(agentId);
    try {
      const res = await fetch(`/api/agent/${agentId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) {
        setToast({ type: "success", msg: `${AGENT_META[agentId]?.name || agentId} 已恢复原始配置` });
      } else {
        setToast({ type: "error", msg: data.error || "恢复失败" });
      }
    } catch (e) {
      setToast({ type: "error", msg: e.message });
    } finally {
      setRestoring(null);
      setTimeout(() => setToast(null), 3000);
    }
  }

  const installedCount = Object.values(agents).filter((a) => a.installed).length;

  return (
    <Card title="Agent 自动配置" subtitle={`检测到 ${installedCount} 个已安装的 Agent`} icon="auto_awesome">
      {/* Target model selector */}
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border-subtle">
        <label className="text-[11.5px] text-text-muted font-medium whitespace-nowrap">目标模型</label>
        <select
          value={targetModel}
          onChange={(e) => setTargetModel(e.target.value)}
          className="flex-1 h-7 px-2 text-[12px] rounded-md bg-surface-2 border border-border-subtle text-text-main focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-colors"
        >
          {combos.length > 0 ? (
            combos.map((c) => (
              <option key={c.id} value={c.name}>{c.name} ({c.models.length} 模型)</option>
            ))
          ) : (
            <option value="">还没有组合，请先创建</option>
          )}
        </select>
      </div>

      {/* Agent list */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 rounded-lg bg-surface-2 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-1.5">
          {Object.entries(AGENT_META).map(([id, meta]) => {
            const info = agents[id];
            const installed = info?.installed;
            const busy = configuring === id || restoring === id;
            return (
              <div
                key={id}
                className="group flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border-subtle/70 hover:border-border hover:bg-surface-2/50 transition-colors duration-100"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <StatusDot installed={installed} />
                  <span className="material-symbols-outlined text-[16px] text-brand-500/80">{meta.icon}</span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-text-main truncate">{meta.name}</p>
                    <p className="text-[11px] text-text-subtle truncate">{meta.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {installed ? (
                    <>
                      <button
                        onClick={() => handleConfigure(id)}
                        disabled={busy}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-100"
                      >
                        {configuring === id ? "配置中..." : "配置"}
                      </button>
                      <button
                        onClick={() => handleRestore(id)}
                        disabled={busy}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-transparent border border-border-subtle text-text-muted hover:text-text hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-100"
                        title="恢复原始配置"
                      >
                        {restoring === id ? "恢复中..." : "恢复"}
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] text-text-subtle font-medium">未安装</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer hint */}
      <div className="mt-3 pt-2.5 border-t border-border-subtle text-[11px] text-text-subtle leading-relaxed">
        配置目标：<code className="font-mono text-brand-500">{resolvedGatewayUrl}</code>
        ，配置前自动备份到 <code className="font-mono">.9router-backup</code>，点"恢复"可还原。
      </div>

      {/* Toast */}
      {toast && (
        <div className={cn(
          "absolute bottom-3 left-3 right-3 px-3 py-2 rounded-lg text-[12px] font-medium backdrop-blur-sm",
          toast.type === "success" && "bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20",
          toast.type === "error" && "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20",
        )}>
          {toast.msg}
        </div>
      )}
    </Card>
  );
}
