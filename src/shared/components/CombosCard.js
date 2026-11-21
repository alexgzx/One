"use client";

import { useState, useEffect } from "react";
import { Card, Button, Modal, Input, Select, ConfirmModal } from "@/shared/components";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import { ModelSelectModal } from "@/shared/components";

const VALID_NAME_REGEX = /^[a-zA-Z0-9_.\-]+$/;

const STRATEGY_OPTIONS = [
  { value: "fallback", label: "顺序", icon: "arrow_forward", desc: "首选失败自动切下一个" },
  { value: "round-robin", label: "轮询", icon: "autorenew", desc: "按顺序均匀分配请求" },
  { value: "fusion", label: "融合", icon: "merge", desc: "多模型同时跑，评审选最佳" },
];

export default function CombosCard() {
  const [combos, setCombos] = useState([]);
  const [comboStrategies, setComboStrategies] = useState({});
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [activeProviders, setActiveProviders] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const { copied, copy } = useCopyToClipboard();

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const [cRes, pRes, sRes] = await Promise.all([
        fetch("/api/combos"),
        fetch("/api/providers"),
        fetch("/api/settings"),
      ]);
      if (cRes.ok) {
        const d = await cRes.json();
        setCombos((d.combos || []).filter((c) => !c.kind || c.kind === "llm"));
      }
      if (pRes.ok) {
        const d = await pRes.json();
        setActiveProviders(d.connections || []);
      }
      if (sRes.ok) {
        const d = await sRes.json();
        setComboStrategies(d.comboStrategies || {});
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(data) {
    try {
      const url = editing ? `/api/combos/${editing.id}` : "/api/combos";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        await fetchData();
        setShowCreate(false);
        setEditing(null);
      }
    } catch (e) { console.error(e); }
  }

  async function handleSetStrategy(comboName, patch) {
    try {
      const updated = { ...comboStrategies };
      const next = { ...(updated[comboName] || {}), ...patch };
      if (!next.fallbackStrategy || next.fallbackStrategy === "fallback") {
        delete updated[comboName];
      } else {
        updated[comboName] = next;
      }
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comboStrategies: updated }),
      });
      setComboStrategies(updated);
    } catch (e) { console.error("Strategy save failed:", e); }
  }

  function handleDelete(id) {
    setConfirmState({
      title: "删除组合",
      message: "删除这个组合？",
      onConfirm: async () => {
        setConfirmState(null);
        await fetch(`/api/combos/${id}`, { method: "DELETE" });
        await fetchData();
      },
    });
  }

  function getStrategy(comboName) {
    return comboStrategies[comboName]?.fallbackStrategy || "fallback";
  }

  return (
    <>
      <Card padding="sm">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-[13px] font-semibold text-text-main flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-brand-500">layers</span>
            自定义 model ID
          </h3>
          <Button icon="add" size="sm" onClick={() => setShowCreate(true)}>新建</Button>
        </div>

        {/* 策略说明 */}
        <div className="mb-2.5 px-2.5 py-2 rounded-lg bg-gradient-to-br from-brand-500/[0.06] to-brand-500/[0.02] border border-brand-500/15 text-[11px] text-text-subtle leading-relaxed">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="material-symbols-outlined text-brand-500 text-[14px]">auto_awesome</span>
            <span className="font-medium text-text-muted">请求调度策略</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {STRATEGY_OPTIONS.map((o) => (
              <div key={o.value} className="flex items-start gap-1 py-1 px-1.5 rounded-md bg-surface-2/50 border border-border-subtle/40">
                <span className="material-symbols-outlined text-brand-500/70 text-[12px] shrink-0 mt-[1px]">{o.icon}</span>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-semibold text-text-main">{o.label}</div>
                  <div className="text-[9.5px] text-text-muted leading-tight">{o.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-1.5">
            {[1, 2].map((i) => (
              <div key={i} className="h-8 rounded-md bg-surface-2 animate-pulse" />
            ))}
          </div>
        ) : combos.length === 0 ? (
          <div className="py-6 text-center">
            <span className="material-symbols-outlined text-[24px] text-text-subtle block mb-2">layers</span>
            <p className="text-[11.5px] text-text-muted mb-2">还没有组合</p>
            <p className="text-[11px] text-text-subtle">
              创建自定义 model ID 指向多个模型
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1 max-h-[180px] overflow-y-auto pr-1">
            {combos.map((combo) => {
              const strategy = getStrategy(combo.name);
              const currentOpt = STRATEGY_OPTIONS.find((o) => o.value === strategy);
              return (
                <div
                  key={combo.id}
                  className="group p-2.5 rounded-lg border border-border-subtle/70 hover:border-border hover:bg-surface-2/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <code className="font-mono text-[12.5px] font-semibold text-text-main truncate">{combo.name}</code>
                        <span className="shrink-0 inline-flex items-center px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                          {combo.models.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {combo.models.slice(0, 2).map((m, i) => (
                          <code key={i} className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-surface-2 text-text-muted truncate max-w-[140px]">{m}</code>
                        ))}
                        {combo.models.length > 2 && (
                          <span className="text-[10px] text-text-subtle">+{combo.models.length - 2}</span>
                        )}
                      </div>
                      {/* 策略简述 */}
                      {currentOpt && (
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-text-muted">
                          <span className="material-symbols-outlined text-brand-500/70" style={{ fontSize: "11px" }}>{currentOpt.icon}</span>
                          <span>{currentOpt.desc}</span>
                        </div>
                      )}
                    </div>
                    {/* 现代 segmented pill 策略切换 + 操作按钮 */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-surface-2/80 border border-border-subtle">
                        {STRATEGY_OPTIONS.map((o) => {
                          const active = strategy === o.value;
                          return (
                            <button
                              key={o.value}
                              onClick={() => handleSetStrategy(combo.name, { fallbackStrategy: o.value })}
                              title={o.desc}
                              className={
                                "inline-flex items-center gap-0.5 h-6 px-1.5 rounded-md text-[10.5px] font-medium transition-all duration-150 " +
                                (active
                                  ? "bg-brand-500 text-white shadow-sm"
                                  : "text-text-muted hover:text-text-main hover:bg-surface/60")
                              }
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: "11px" }}>{o.icon}</span>
                              {o.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => copy(combo.name, combo.id)}
                          className="p-1 rounded hover:bg-surface-2 text-text-muted hover:text-brand-500 transition-colors"
                          title="复制组合名"
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {copied === combo.id ? "check" : "content_copy"}
                          </span>
                        </button>
                        <button
                          onClick={() => setEditing(combo)}
                          className="p-1 rounded hover:bg-surface-2 text-text-muted hover:text-brand-500 transition-colors"
                          title="编辑"
                        >
                          <span className="material-symbols-outlined text-[14px]">edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(combo.id)}
                          className="p-1 rounded hover:bg-red-500/10 text-text-muted hover:text-red-500 transition-colors"
                          title="删除"
                        >
                          <span className="material-symbols-outlined text-[14px]">delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Create/Edit Combo Modal */}
      <ComboModal
        key={editing?.id || "new"}
        isOpen={showCreate || !!editing}
        combo={editing}
        activeProviders={activeProviders}
        strategies={comboStrategies}
        onClose={() => { setShowCreate(false); setEditing(null); }}
        onSave={handleSave}
      />

      {/* Confirm Delete */}
      <ConfirmModal
        isOpen={!!confirmState}
        onClose={() => setConfirmState(null)}
        onConfirm={confirmState?.onConfirm}
        title={confirmState?.title}
        message={confirmState?.message}
        variant="danger"
      />
    </>
  );
}

function ComboModal({ isOpen, combo, onClose, onSave, activeProviders, strategies }) {
  const [name, setName] = useState(combo?.name || "");
  const [models, setModels] = useState(combo?.models || []);
  const [showModelSelect, setShowModelSelect] = useState(false);
  const [nameError, setNameError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(combo?.name || "");
    setModels(combo?.models || []);
    setNameError("");
  }, [combo, isOpen]);

  function validateName(v) {
    if (!v.trim()) { setNameError("名称必填"); return false; }
    if (!VALID_NAME_REGEX.test(v)) { setNameError("只允许字母、数字、-、_、."); return false; }
    setNameError(""); return true;
  }

  async function handleSave() {
    if (!validateName(name)) return;
    setSaving(true);
    await onSave({ name: name.trim(), models });
    setSaving(false);
  }

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title={combo ? "编辑组合" : "新建组合"}>
        <div className="flex flex-col gap-3">
          <div>
            <Input
              label="组合名称 (model ID)"
              value={name}
              onChange={(e) => { setName(e.target.value); if (e.target.value) validateName(e.target.value); }}
              placeholder="my-combo"
              error={nameError}
            />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block">模型列表</label>
            {models.length === 0 ? (
              <div className="text-center py-4 border border-dashed border-border rounded-lg bg-surface-2/50">
                <span className="material-symbols-outlined text-text-muted text-lg">layers</span>
                <p className="text-[11px] text-text-muted mt-1">还没添加模型</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-[200px] overflow-y-auto p-2 rounded-lg bg-surface-2/50 border border-border-subtle">
                {models.map((m, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface text-[11px] font-mono border border-border-subtle">
                    <span className="text-text-subtle">{i + 1}.</span>
                    {m}
                    <button onClick={() => setModels(models.filter((_, j) => j !== i))} className="text-text-subtle hover:text-red-500 ml-0.5">
                      <span className="material-symbols-outlined text-[12px]">close</span>
                    </button>
                  </span>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowModelSelect(true)}
              className="w-full mt-2 py-2 border border-dashed border-border rounded-lg text-[12px] text-brand-500 font-medium hover:border-brand-500/50 hover:bg-brand-500/5 transition-colors flex items-center justify-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">add</span>
              添加模型
            </button>
          </div>
          <div className="flex gap-2 pt-1">
            <Button onClick={onClose} variant="ghost" fullWidth size="sm">取消</Button>
            <Button onClick={handleSave} fullWidth size="sm" disabled={!name.trim() || !!nameError || saving}>
              {saving ? "保存中..." : combo ? "保存" : "创建"}
            </Button>
          </div>
        </div>
      </Modal>
      <ModelSelectModal
        isOpen={showModelSelect}
        onClose={() => setShowModelSelect(false)}
        onSelect={(m) => { if (!models.includes(m.value)) setModels([...models, m.value]); }}
        activeProviders={activeProviders}
        addedModelValues={models}
        closeOnSelect={false}
        title="添加模型到组合"
      />
    </>
  );
}
