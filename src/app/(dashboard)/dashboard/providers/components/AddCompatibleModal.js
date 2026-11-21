"use client";

import { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { Button, Input, Modal } from "@/shared/components";

const VARIANT_CONFIG = {
  openai: {
    title: "添加 OpenAI 兼容",
    type: "openai-compatible",
    defaultBaseUrl: "https://api.openai.com/v1",
    namePlaceholder: "OpenAI 兼容 (生产)",
    baseUrlHint: "使用 OpenAI 兼容 API 的基础 URL（以 /v1 结尾）。",
    errorLabel: "OpenAI 兼容",
    defaultApiType: "chat",
  },
  anthropic: {
    title: "添加 Anthropic 兼容",
    type: "anthropic-compatible",
    defaultBaseUrl: "https://api.anthropic.com/v1",
    namePlaceholder: "Anthropic 兼容 (生产)",
    baseUrlHint: "使用 Anthropic 兼容 API 的基础 URL（以 /v1 结尾）。系统将追加 /messages。",
    errorLabel: "Anthropic 兼容",
    defaultApiType: null,
  },
};

// 12 种预设图标 pattern（颜色 + 渐变 + 几何形状）
const ICON_PATTERNS = [
  { id: "indigo",   bg: "#4F46E5", fg: "#818CF8",  symbol: "◆" },
  { id: "emerald",  bg: "#059669", fg: "#6EE7B7",  symbol: "✦" },
  { id: "amber",    bg: "#D97706", fg: "#FCD34D",  symbol: "◈" },
  { id: "rose",     bg: "#E11D48", fg: "#FDA4AF",  symbol: "♥" },
  { id: "sky",      bg: "#0284C7", fg: "#7DD3FC",  symbol: "▲" },
  { id: "violet",   bg: "#7C3AED", fg: "#C4B5FD",  symbol: "●" },
  { id: "teal",     bg: "#0D9488", fg: "#5EEAD4",  symbol: "■" },
  { id: "orange",   bg: "#EA580C", fg: "#FDBA74",  symbol: "◉" },
  { id: "fuchsia",  bg: "#C026D3", fg: "#F0ABFC",  symbol: "✧" },
  { id: "lime",     bg: "#65A30D", fg: "#BEF264",  symbol: "⬢" },
  { id: "cyan",     bg: "#0891B2", fg: "#67E8F9",  symbol: "✺" },
  { id: "slate",    bg: "#475569", fg: "#CBD5E1",  symbol: "✱" },
];

function slugify(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "provider";
}

function patternForName(name) {
  // 根据名字 hash 分配稳定的图案
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ICON_PATTERNS[h % ICON_PATTERNS.length];
}

function IconPattern({ pattern, size = 32 }) {
  return (
    <div
      className="flex items-center justify-center rounded-lg font-bold shrink-0"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${pattern.fg}22, ${pattern.bg})`,
        color: pattern.fg,
        fontSize: size * 0.55,
        boxShadow: `inset 0 0 0 1px ${pattern.fg}33, 0 2px 6px ${pattern.bg}33`,
      }}
    >
      {pattern.symbol}
    </div>
  );
}

function AddCompatibleModal({ variant, isOpen, onClose, onCreated }) {
  const config = VARIANT_CONFIG[variant];
  const [name, setName] = useState("");
  const [baseUrl, setBaseUrl] = useState(config.defaultBaseUrl);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPattern, setSelectedPattern] = useState(() => patternForName("custom"));

  // 名字变化时自动分配 pattern（如果用户没手动选）
  const autoPrefix = useMemo(() => {
    const slug = slugify(name);
    if (variant === "openai") return `oc-${slug}`;
    return `ac-${slug}`;
  }, [name, variant]);

  const handleSubmit = async () => {
    if (!name.trim() || !baseUrl.trim()) return;
    setSubmitting(true);
    try {
      const body = {
        name: name.trim(),
        prefix: autoPrefix,
        baseUrl: baseUrl.trim(),
        type: config.type,
        icon: {
          pattern: selectedPattern.id,
          bg: selectedPattern.bg,
          fg: selectedPattern.fg,
        },
      };
      if (config.defaultApiType) body.apiType = config.defaultApiType;
      const res = await fetch("/api/provider-nodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        onCreated(data.node);
        setName("");
        setBaseUrl(config.defaultBaseUrl);
      }
    } catch (error) {
      console.log(`Error creating ${config.errorLabel} node:`, error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} title={config.title} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {/* 图标选择 */}
        <div>
          <label className="text-xs font-medium mb-1.5 block text-text-muted">图标</label>
          <div className="flex items-center gap-3">
            <IconPattern pattern={selectedPattern} size={44} />
            <div className="grid grid-cols-6 gap-1.5">
              {ICON_PATTERNS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPattern(p)}
                  title={p.id}
                  className={`p-0.5 rounded transition-all ${selectedPattern.id === p.id ? "ring-2 ring-brand-500 ring-offset-1 ring-offset-surface" : "hover:bg-surface-2"}`}
                >
                  <IconPattern pattern={p} size={26} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <Input label="名称" value={name} onChange={(e) => setName(e.target.value)} placeholder={config.namePlaceholder} hint="必填。此节点的友好标签。" autoFocus />
        <Input label="基础 URL" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder={config.defaultBaseUrl} hint={config.baseUrlHint} />

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={handleSubmit} fullWidth disabled={!name.trim() || !baseUrl.trim() || submitting}>
            {submitting ? "创建中..." : "创建"}
          </Button>
          <Button onClick={onClose} variant="ghost" fullWidth>取消</Button>
        </div>
      </div>
    </Modal>
  );
}

AddCompatibleModal.propTypes = {
  variant: PropTypes.oneOf(["openai", "anthropic"]).isRequired,
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onCreated: PropTypes.func.isRequired,
};

export default AddCompatibleModal;
