"use client";

import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Card, CardSkeleton, Badge, Button, Toggle } from "@/shared/components";
import ProviderIcon from "@/shared/components/ProviderIcon";
import { APIKEY_PROVIDERS } from "@/shared/constants/config";
import {
  FREE_PROVIDERS,
  FREE_TIER_PROVIDERS,
  OPENAI_COMPATIBLE_PREFIX,
  ANTHROPIC_COMPATIBLE_PREFIX,
} from "@/shared/constants/providers";
import Link from "next/link";
import { getErrorCode, getRelativeTime } from "@/shared/utils";
import { useNotificationStore } from "@/store/notificationStore";
import { useHeaderSearchStore } from "@/store/headerSearchStore";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, rectSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import AddCompatibleModal from "./components/AddCompatibleModal";

// ── API Key 白名单（仅国内厂商 + 本地 Ollama）─────────────────────────────
// 其他国外厂商（OpenAI, Anthropic, Groq, Mistral, Perplexity 等）均已移除
const APIKEY_ALLOWLIST = new Set([
  // 本地 / 基础设施
  "ollama-local",
  "siliconflow",
  // 国内大厂
  "alicode",
  "alicode-intl",
  "amd",
  "baidu",
  "deepseek",
  "glm",
  "glm-cn",
  "hunyuan",
  "kimi",
  "minimax",
  "minimax-cn",
  "sensenova",
  "stepfun",
  "volcengine-ark",
  "xiaomi-mimo",
  "xiaomi-tokenplan",
  "xunfei",
]);

function getStatusDisplay(connected, error, errorCode) {
  const parts = [];
  if (connected > 0) {
    parts.push(<Badge key="connected" variant="success" size="sm" dot>{connected} 已连接</Badge>);
  }
  if (error > 0) {
    const errText = errorCode ? `${error} 错误 (${errorCode})` : `${error} 错误`;
    parts.push(<Badge key="error" variant="error" size="sm" dot>{errText}</Badge>);
  }
  if (parts.length === 0) return <span className="text-text-muted">无连接</span>;
  return parts;
}

function getConnectionErrorTag(connection) {
  if (!connection) return null;
  const explicitType = connection.lastErrorType;
  if (explicitType === "runtime_error") return "RUNTIME";
  if (["upstream_auth_error", "auth_missing", "token_refresh_failed", "token_expired"].includes(explicitType)) return "AUTH";
  if (explicitType === "upstream_rate_limited") return "429";
  if (explicitType === "upstream_unavailable") return "5XX";
  if (explicitType === "network_error") return "NET";
  const numericCode = Number(connection.errorCode);
  if (Number.isFinite(numericCode) && numericCode >= 400) return String(numericCode);
  const fromMessage = getErrorCode(connection.lastError);
  if (fromMessage === "401" || fromMessage === "403") return "AUTH";
  if (fromMessage && fromMessage !== "ERR") return fromMessage;
  return "ERR";
}

export default function ProvidersPage() {
  const [connections, setConnections] = useState([]);
  const [providerNodes, setProviderNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddCompatibleModal, setShowAddCompatibleModal] = useState(false);
  const [showAddAnthropicCompatibleModal, setShowAddAnthropicCompatibleModal] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const notify = useNotificationStore();
  const searchQuery = useHeaderSearchStore((s) => s.query);
  const registerSearch = useHeaderSearchStore((s) => s.register);
  const unregisterSearch = useHeaderSearchStore((s) => s.unregister);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => {
    registerSearch("搜索提供商...");
    return () => unregisterSearch();
  }, [registerSearch, unregisterSearch]);

  const matchSearch = (name) => !searchQuery.trim() || name.toLowerCase().includes(searchQuery.trim().toLowerCase());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cr, nr] = await Promise.all([fetch("/api/providers"), fetch("/api/provider-nodes")]);
        if (cr.ok) { const d = await cr.json(); setConnections(d.connections || []); }
        if (nr.ok) { const d = await nr.json(); setProviderNodes(d.nodes || []); }
      } catch (e) { console.log("Error fetching data:", e); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const getProviderStats = (providerId, authType) => {
    const authTypes = Array.isArray(authType) ? authType : [authType];
    const providerConnections = connections.filter((c) => c.provider === providerId && authTypes.includes(c.authType));
    const getEffectiveStatus = (conn) => {
      const isCooldown = Object.entries(conn).some(([k, v]) => k.startsWith("modelLock_") && v && new Date(v).getTime() > Date.now());
      return conn.testStatus === "unavailable" && !isCooldown ? "active" : conn.testStatus;
    };
    const connected = providerConnections.filter((c) => {
      const s = getEffectiveStatus(c);
      return s === "active" || s === "success";
    }).length;
    const errorConns = providerConnections.filter((c) => {
      const s = getEffectiveStatus(c);
      return s === "error" || s === "expired" || s === "unavailable";
    });
    const error = errorConns.length;
    const allDisabled = providerConnections.length > 0 && providerConnections.every((c) => c.isActive === false);
    const latestError = errorConns.sort((a, b) => new Date(b.lastErrorAt || 0) - new Date(a.lastErrorAt || 0))[0];
    const errorCode = latestError ? getConnectionErrorTag(latestError) : null;
    const errorTime = latestError?.lastErrorAt ? getRelativeTime(latestError.lastErrorAt) : null;
    return { connected, error, total: providerConnections.length, errorCode, errorTime, allDisabled };
  };

  const handleToggleProvider = async (providerId, authType, newActive) => {
    const authTypes = Array.isArray(authType) ? authType : [authType];
    const matches = (c) => c.provider === providerId && authTypes.includes(c.authType);
    const providerConns = connections.filter(matches);
    setConnections((prev) => prev.map((c) => (matches(c) ? { ...c, isActive: newActive } : c)));
    await Promise.allSettled(providerConns.map((c) =>
      fetch(`/api/providers/${c.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: newActive }),
      }),
    ));
  };

  // ── 收集所有卡片（统一扁平列表）─────────────────────────────────────────
  const cards = [];

  // 1. 自定义兼容端点 (OpenAI / Anthropic)
  providerNodes
    .filter((node) => ["openai-compatible", "anthropic-compatible"].includes(node.type))
    .forEach((node) => {
      if (!matchSearch(node.name || node.id)) return;
      cards.push({
        key: node.id,
        providerId: node.id,
        name: node.name || (node.type === "anthropic-compatible" ? "Anthropic Compatible" : "OpenAI Compatible"),
        color: node.type === "anthropic-compatible" ? "#D97757" : "#10A37F",
        textIcon: node.type === "anthropic-compatible" ? "AC" : "OC",
        source: "compatible",
        stats: getProviderStats(node.id, "apikey"),
        iconPath: node.type === "anthropic-compatible" ? "/providers/anthropic-m.png" : (node.apiType === "responses" ? "/providers/oai-r.png" : "/providers/oai-cc.png"),
        isAnthropicCompatible: node.type === "anthropic-compatible",
        apiType: node.apiType,
      });
    });

  // 2. 免费提供商 (noAuth, 开箱即用)
  Object.entries(FREE_PROVIDERS).forEach(([id, info]) => {
    if (info.hidden) return;
    if (!matchSearch(info.name)) return;
    cards.push({
      key: id,
      providerId: id,
      ...info,
      source: "free",
      authTypes: id === "kiro" ? ["oauth", "apikey", "api_key"] : "oauth",
      stats: getProviderStats(id, id === "kiro" ? ["oauth", "apikey", "api_key"] : "oauth"),
    });
  });

  // 3. Free Tier (需要 OAuth 但自带免费额度)
  Object.entries(FREE_TIER_PROVIDERS).forEach(([id, info]) => {
    if (info.hidden) return;
    if (!matchSearch(info.name)) return;
    if (!(info.serviceKinds ?? ["llm"]).includes("llm")) return;
    cards.push({
      key: id,
      providerId: id,
      ...info,
      source: "freeTier",
      stats: getProviderStats(id, "apikey"),
    });
  });

  // 4. API Key 提供商（仅白名单）
  Object.entries(APIKEY_PROVIDERS).forEach(([id, info]) => {
    if (!APIKEY_ALLOWLIST.has(id)) return;
    if (info.hidden) return;
    if (!matchSearch(info.name)) return;
    if (!(info.serviceKinds ?? ["llm"]).includes("llm")) return;
    cards.push({
      key: id,
      providerId: id,
      ...info,
      source: "apikey",
      stats: getProviderStats(id, "apikey"),
    });
  });

  // 排序：连接中的优先 → noAuth 就绪优先 → priority → 名称
  cards.sort((a, b) => {
    const isReadyA = a.stats.connected > 0 || a.noAuth;
    const isReadyB = b.stats.connected > 0 || b.noAuth;
    if (isReadyA !== isReadyB) return isReadyA ? -1 : 1;
    const pa = a.priority ?? 999;
    const pb = b.priority ?? 999;
    if (pa !== pb) return pa - pb;
    return (a.name || "").localeCompare(b.name || "");
  });

  // 兼容端点单独放最前（排序优先）
  const sortOrder = (c) => {
    if (c.source === "compatible") return 0;
    if (c.source === "free") return 1;
    if (c.source === "freeTier") return 2;
    return 3;
  };
  cards.sort((a, b) => sortOrder(a) - sortOrder(b));

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6 px-1 sm:px-0">
      {/* 操作栏 */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg sm:text-xl font-semibold flex items-center gap-2 leading-tight">
            <span className="material-symbols-outlined text-brand-500 text-[20px]">hub</span>
            提供商
          </h2>
          <span className="text-[11px] text-text-muted px-1.5 py-0.5 rounded bg-surface-2">
            {cards.length} 个
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" icon="add" variant="ghost" onClick={() => setShowAddCompatibleModal(true)}>
            添加 OpenAI 兼容
          </Button>
          <Button size="sm" icon="add" onClick={() => setShowAddAnthropicCompatibleModal(true)}>
            添加 Anthropic 兼容
          </Button>
        </div>
      </div>

      {/* 统一网格 */}
      {cards.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-border rounded-xl">
          <span className="material-symbols-outlined text-[32px] text-text-muted mb-2">search_off</span>
          <p className="text-text-muted text-sm">没有匹配的提供商</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter}>
          <SortableContext items={cards.map((c) => c.key)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {cards.map((c) => (
                <ProviderCard
                  key={c.key}
                  providerId={c.providerId}
                  provider={c}
                  stats={c.stats}
                  source={c.source}
                  onToggle={(active) => {
                    const at = c.source === "free" ? (c.authTypes || "oauth") : "apikey";
                    handleToggleProvider(c.providerId, at, active);
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {showAddCompatibleModal && (
        <AddCompatibleModal
          variant="openai"
          isOpen={showAddCompatibleModal}
          onClose={() => setShowAddCompatibleModal(false)}
          onCreated={(node) => {
            setProviderNodes((prev) => [...prev, node]);
            setShowAddCompatibleModal(false);
          }}
        />
      )}
      {showAddAnthropicCompatibleModal && (
        <AddCompatibleModal
          variant="anthropic"
          isOpen={showAddAnthropicCompatibleModal}
          onClose={() => setShowAddAnthropicCompatibleModal(false)}
          onCreated={(node) => {
            setProviderNodes((prev) => [...prev, node]);
            setShowAddAnthropicCompatibleModal(false);
          }}
        />
      )}

      {testResults && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[6vh]" onClick={() => setTestResults(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative bg-surface border border-border rounded-xl w-full max-w-[600px] max-h-[86vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3 border-b border-border bg-surface/95 backdrop-blur-sm rounded-t-xl">
              <h3 className="font-semibold">测试结果</h3>
              <button onClick={() => setTestResults(null)} className="p-1 rounded-lg hover:bg-bg text-text-muted hover:text-text-main transition-colors">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
            <div className="p-5">
              <pre className="text-xs text-text-muted whitespace-pre-wrap">{JSON.stringify(testResults, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProviderCard({ providerId, provider, stats, source, onToggle }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: providerId });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : "auto",
  };
  const { connected, error, errorCode, errorTime, allDisabled } = stats;
  const isNoAuth = !!provider.noAuth;
  const isReady = connected > 0 || isNoAuth;

  const getIconPath = () => {
    if (source === "compatible") return provider.iconPath;
    return `/providers/${provider.id}.png`;
  };

  const getSourceBadge = () => {
    if (source === "compatible") return <Badge variant="default" size="sm">自定义</Badge>;
    if (source === "free") return <Badge variant="success" size="sm">免费</Badge>;
    if (source === "freeTier") return <Badge variant="default" size="sm">Free Tier</Badge>;
    return null;
  };

  return (
    <div ref={setNodeRef} style={style} className="group min-w-0">
      <Link href={`/dashboard/providers/${providerId}`} className="block">
        <Card
          padding="xs"
          className={`h-full transition-all duration-300 ease-out ${allDisabled ? "opacity-50" : "hover:scale-[1.02]"} ${isDragging ? "shadow-2xl" : ""}`}
        >
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="relative size-8 shrink-0 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg"
                style={{
                  backgroundColor: `${provider.color?.length > 7 ? provider.color : (provider.color || "#666") + "15"}`,
                  boxShadow: isReady ? `0 0 12px ${provider.color || "#666"}30` : "none",
                }}
              >
                {isReady && (
                  <div className="absolute -top-1 -right-1 size-3 rounded-full bg-green-500 border-2 border-white dark:border-zinc-800 shadow-sm" style={{ boxShadow: "0 0 8px rgba(34, 197, 94, 0.5)" }} />
                )}
                <ProviderIcon
                  src={getIconPath()}
                  alt={provider.name}
                  size={30}
                  className="object-contain rounded-lg max-w-[32px] max-h-[32px]"
                  fallbackText={provider.textIcon || providerId.slice(0, 2).toUpperCase()}
                  fallbackColor={provider.color}
                />
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-semibold transition-colors duration-200 group-hover:text-primary">
                  {provider.name}
                </h3>
                <div className="flex min-w-0 items-center gap-1.5 text-xs flex-wrap">
                  {allDisabled ? (
                    <Badge variant="default" size="sm">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">pause_circle</span>
                        已禁用
                      </span>
                    </Badge>
                  ) : isNoAuth ? (
                    <Badge variant="success" size="sm" dot className="animate-pulse">就绪</Badge>
                  ) : (
                    <>
                      {getStatusDisplay(connected, error, errorCode)}
                      {errorTime && <span className="text-text-muted">{errorTime}</span>}
                    </>
                  )}
                  {getSourceBadge()}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {stats.total > 0 && (
                <div
                  className="opacity-100 transition-all duration-200 sm:opacity-0 sm:group-hover:opacity-100"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(!allDisabled); }}
                >
                  <Toggle size="sm" checked={!allDisabled} onChange={() => {}} title={allDisabled ? "启用" : "禁用"} />
                </div>
              )}
              <div
                {...attributes}
                {...listeners}
                onClick={(e) => e.stopPropagation()}
                className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-grab active:cursor-grabbing"
                title="拖拽排序"
              >
                {[0, 1].map((row) => (
                  <div key={row} className="flex gap-0.5">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="w-1 h-1 rounded-full bg-text-muted" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </Link>
    </div>
  );
}

ProviderCard.propTypes = {
  providerId: PropTypes.string.isRequired,
  provider: PropTypes.shape({
    name: PropTypes.string.isRequired,
    color: PropTypes.string,
    textIcon: PropTypes.string,
  }).isRequired,
  stats: PropTypes.shape({
    connected: PropTypes.number,
    error: PropTypes.number,
    errorCode: PropTypes.string,
    errorTime: PropTypes.string,
    allDisabled: PropTypes.bool,
  }).isRequired,
  source: PropTypes.oneOf(["compatible", "free", "freeTier", "apikey"]).isRequired,
  onToggle: PropTypes.func.isRequired,
};
