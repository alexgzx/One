"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles, BookOpen, FileText, Wrench, Gem, Compass, Radar, Palette,
  GraduationCap, GripVertical, Gamepad2, Briefcase, Code2, BadgeCheck, Bot,
  Package, Search, RotateCcw, ArrowUpRight, Newspaper, Plus, X, Globe, Trash2,
} from "lucide-react";
import { cn } from "@/shared/utils/cn";
import Draggable from "react-draggable";

const CATEGORIES = ["全部", "课程", "工具", "文档", "社区", "资料"];

const CUSTOM_CARDS_KEY = "vibe-custom-cards";

// 卡片配置
const vibeCards = [
  {
    id: "aihot-news",
    title: "AI HOT 资讯",
    description: "每日 AI 精选、热点、日报与周报，一站看完行业动态。",
    category: "资料",
    url: "https://aihot.news/",
    icon: Newspaper,
    bgColor: "bg-red-50 dark:bg-red-500/15",
    iconColor: "text-red-500 dark:text-red-400",
    // aihot.news 设置了 X-Frame-Options: SAMEORIGIN：
    // 桌面版可用 BrowserView 在应用内打开，浏览器版只能新窗口
    frameBlocked: true,
  },
  {
    id: "ai-agent-learn",
    title: "AI Agent学习平台",
    description: "Datawhale 的 Agent 系统课程与实践项目，从原理到落地。",
    category: "课程",
    url: "https://www.datawhale.cn/learn",
    icon: Sparkles,
    bgColor: "bg-blue-50 dark:bg-blue-500/15",
    iconColor: "text-blue-500 dark:text-blue-400",
  },
  {
    id: "vibe-tutorial",
    title: "Vibe coding教程",
    description: "从零掌握 Vibe Coding 的工作流、提示技巧与协作方式。",
    category: "课程",
    url: "https://www.vibevibe.cn/zh/",
    icon: BookOpen,
    bgColor: "bg-violet-50 dark:bg-violet-500/15",
    iconColor: "text-violet-500 dark:text-violet-400",
  },
  {
    id: "vibe-terms",
    title: "Vibe coding专业术语",
    description: "快速查阅 Vibe Coding 常见术语、概念与中英文对照。",
    category: "文档",
    url: "https://vibe-hub.org/",
    icon: FileText,
    bgColor: "bg-amber-50 dark:bg-amber-500/15",
    iconColor: "text-amber-500 dark:text-amber-400",
  },
  {
    id: "workbuddy-guide",
    title: "WorkBuddy指南",
    description: "WorkBuddy 安装、配置、模型接入与实战使用说明。",
    category: "工具",
    url: "https://workbuddy.homes/",
    icon: Wrench,
    bgColor: "bg-slate-50 dark:bg-slate-500/15",
    iconColor: "text-slate-600 dark:text-slate-400",
  },
  {
    id: "skillhub",
    title: "Skills宝藏仓库",
    description: "精选 AI Skills 与可复用的自动化工作流合集。",
    category: "工具",
    url: "https://skillhub.cn/",
    icon: Gem,
    bgColor: "bg-emerald-50 dark:bg-emerald-500/15",
    iconColor: "text-emerald-500 dark:text-emerald-400",
  },
  {
    id: "ai-nav",
    title: "AI导航库",
    description: "主流 AI 工具、模型与站点的分类导航入口。",
    category: "工具",
    url: "https://ai.codefather.cn/",
    icon: Compass,
    bgColor: "bg-sky-50 dark:bg-sky-500/15",
    iconColor: "text-sky-500 dark:text-sky-400",
  },
  {
    id: "vibe-radar",
    title: "Vibe Coding雷达",
    description: "追踪 Vibe Coding 热门项目、产品与社区动态。",
    category: "社区",
    url: "https://radar.lyihub.com/?track=fun#top",
    icon: Radar,
    bgColor: "bg-rose-50 dark:bg-rose-500/15",
    iconColor: "text-rose-500 dark:text-rose-400",
  },
  {
    id: "frontend-design-templates",
    title: "前端设计模板参考",
    description: "高质量前端页面、组件与视觉风格参考库。",
    category: "工具",
    url: "https://www.vibehub.xin/styles",
    icon: Palette,
    bgColor: "bg-teal-50 dark:bg-teal-500/15",
    iconColor: "text-teal-500 dark:text-teal-400",
  },
  {
    id: "ai-handbook",
    title: "AI入门手册",
    description: "面向新手的 AI 基础知识、提示词与实操案例。",
    category: "课程",
    url: "https://www.jxxy.net/ai/",
    icon: GraduationCap,
    bgColor: "bg-indigo-50 dark:bg-indigo-500/15",
    iconColor: "text-indigo-500 dark:text-indigo-400",
  },
  {
    id: "interactive-ai-basics",
    title: "交互式入门AI学习",
    description: "边学边练的交互式 AI 入门体验，适合零基础。",
    category: "课程",
    url: "https://pmaker.space/",
    icon: Gamepad2,
    bgColor: "bg-cyan-50 dark:bg-cyan-500/15",
    iconColor: "text-cyan-500 dark:text-cyan-400",
  },
  {
    id: "doubao-work-guide",
    title: "豆包工作入门手册",
    description: "豆包在写作、办公与日常工作中的实用方法。",
    category: "工具",
    url: "https://doubaowork.homes/",
    icon: Briefcase,
    bgColor: "bg-orange-50 dark:bg-orange-500/15",
    iconColor: "text-orange-500 dark:text-orange-400",
  },
  {
    id: "codex-guide",
    title: "codex入门手册",
    description: "Codex 的配置、使用方式与常见问题说明。",
    category: "文档",
    url: "https://codexguide.ai/",
    icon: Code2,
    bgColor: "bg-fuchsia-50 dark:bg-fuchsia-500/15",
    iconColor: "text-fuchsia-500 dark:text-fuchsia-400",
  },
  {
    id: "cola-skills",
    title: "精选skills",
    description: "社区精选 Skills 合集，快速找到可直接使用的技能。",
    category: "工具",
    url: "https://colaskill.com/zh/",
    icon: BadgeCheck,
    bgColor: "bg-lime-50 dark:bg-lime-500/15",
    iconColor: "text-lime-600 dark:text-lime-400",
  },
  {
    id: "interactive-agent-learn",
    title: "交互式智能体学习",
    description: "以交互方式理解智能体原理、工具调用与实战。",
    category: "课程",
    url: "https://xueai.miyang.cn/",
    icon: Bot,
    bgColor: "bg-purple-50 dark:bg-purple-500/15",
    iconColor: "text-purple-500 dark:text-purple-400",
  },
  {
    id: "ai-resource-pack",
    title: "AI资料包",
    description: "飞书知识库：提示词、工作流、Agent 实战资料持续更新。",
    category: "资料",
    url: "https://my.feishu.cn/wiki/QPGjwRZtqiAavykAzScc4toJntc",
    icon: Package,
    bgColor: "bg-pink-50 dark:bg-pink-500/15",
    iconColor: "text-pink-500 dark:text-pink-400",
    featured: true,
  },
];

function VibeCard({ title, description, category, icon: Icon, bgColor, iconColor, featured, external, onDelete, onClick }) {
  return (
    <div
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl p-4 text-left",
        featured ? "min-h-[196px]" : "min-h-[176px]",
        "bg-gradient-to-br from-white via-white to-blue-50/70",
        "dark:from-zinc-900 dark:via-zinc-900 dark:to-blue-950/25",
        "border border-blue-100/80 dark:border-blue-900/40",
        "shadow-[0_8px_24px_-14px_rgba(37,99,235,0.35),0_2px_6px_-2px_rgba(0,0,0,0.06)]",
        "hover:shadow-[0_22px_44px_-18px_rgba(37,99,235,0.5),0_8px_16px_-8px_rgba(0,0,0,0.12)]",
        "dark:shadow-[0_8px_24px_-14px_rgba(0,0,0,0.65)]",
        "dark:hover:shadow-[0_22px_44px_-18px_rgba(37,99,235,0.35)]",
        "hover:border-blue-200 dark:hover:border-blue-800/70",
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/90 before:to-transparent dark:before:via-white/10",
        "transition-all duration-300 ease-out cursor-pointer",
        "hover:-translate-y-1.5",
        featured && "border-blue-200/80 dark:border-blue-800/50"
      )}
      onClick={onClick}
    >
      {/* 蓝色光晕 */}
      <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-blue-400/15 opacity-70 blur-2xl transition-opacity duration-300 group-hover:opacity-100 dark:bg-blue-500/10" />

      {/* 拖拽手柄 */}
      <div className="absolute top-2.5 right-10 opacity-0 group-hover:opacity-30 transition-opacity duration-200 cursor-move">
        <GripVertical size={14} className="text-zinc-400 dark:text-zinc-500" />
      </div>

      {/* 删除按钮：仅自定义网站显示 */}
      {onDelete ? (
        <button
          type="button"
          title="删除这个网站"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          className="absolute right-2.5 top-2.5 z-10 flex size-6 items-center justify-center rounded-md text-zinc-400 opacity-0 transition-opacity duration-200 hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 dark:hover:bg-red-500/15 dark:hover:text-red-400"
        >
          <Trash2 size={13} />
        </button>
      ) : null}

      <div className="relative mb-3 flex items-center justify-between gap-2">
        <div
          className={cn(
            "flex items-center justify-center w-10 h-10 rounded-xl",
            bgColor,
            iconColor,
            "ring-1 ring-white/70 dark:ring-white/10",
            "shadow-sm transition-all duration-300",
            "group-hover:scale-105 group-hover:shadow-md"
          )}
        >
          <Icon size={20} strokeWidth={1.5} />
        </div>
        <span className="rounded-full bg-blue-50/90 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
          {category}
        </span>
      </div>

      <h3 className="relative text-base font-bold leading-snug tracking-tight text-zinc-900 dark:text-white">
        {title}
      </h3>
      <p className="relative mt-1.5 line-clamp-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
        {description}
      </p>

      <div className="relative mt-auto flex items-center justify-end pt-3">
        <span className="flex items-center gap-1 text-[11px] font-medium text-blue-500 opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:text-blue-300">
          {external ? "新窗口打开" : "打开"}
          <ArrowUpRight size={13} />
        </span>
      </div>
    </div>
  );
}

export default function VibeCodingPage() {
  const router = useRouter();
  const containerRef = useRef(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部");
  const [positions, setPositions] = useState(() => {
    // 从 localStorage 恢复位置
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vibe-card-positions");
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });

  // 用户自定义网站（只存数据字段，图标在渲染时补齐）
  const [customCards, setCustomCards] = useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(CUSTOM_CARDS_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [draft, setDraft] = useState({ title: "", url: "", description: "", category: "资料" });
  const [formError, setFormError] = useState("");

  // 保存位置到 localStorage
  useEffect(() => {
    localStorage.setItem("vibe-card-positions", JSON.stringify(positions));
  }, [positions]);

  // 保存自定义网站到 localStorage
  useEffect(() => {
    localStorage.setItem(CUSTOM_CARDS_KEY, JSON.stringify(customCards));
  }, [customCards]);

  const handleCardClick = (card) => {
    const isElectron = typeof window !== "undefined" && !!window.electronAPI;
    // 禁止 iframe 嵌入的站点（如 aihot.news）：桌面版用 BrowserView 在应用内打开，
    // 浏览器版无法绕过 X-Frame-Options，只能新窗口打开。
    if (card.frameBlocked && !isElectron) {
      window.open(card.url, "_blank", "noopener,noreferrer");
      return;
    }
    const encodedUrl = encodeURIComponent(card.url);
    const encodedTitle = encodeURIComponent(card.title);
    router.push(`/dashboard/vibe-coding/viewer?url=${encodedUrl}&title=${encodedTitle}`);
  };

  const handleAddWebsite = () => {
    const title = draft.title.trim();
    let url = draft.url.trim();

    if (!title) {
      setFormError("请填写网站名称");
      return;
    }
    if (!url) {
      setFormError("请填写网站地址");
      return;
    }
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad protocol");
    } catch {
      setFormError("网址格式不正确，请填写 http:// 或 https:// 开头的地址");
      return;
    }

    setCustomCards((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        title,
        url,
        description: draft.description.trim() || "我的自定义网站",
        category: draft.category,
      },
    ]);
    setDraft({ title: "", url: "", description: "", category: "资料" });
    setFormError("");
    setShowAddDialog(false);
  };

  const handleDeleteCard = (id) => {
    setCustomCards((prev) => prev.filter((card) => card.id !== id));
    setPositions((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleDragStop = (id, data) => {
    setPositions((prev) => ({
      ...prev,
      [id]: { x: data.x, y: data.y },
    }));
  };

  const resetLayout = () => {
    setPositions({});
    localStorage.removeItem("vibe-card-positions");
  };

  const keyword = query.trim().toLowerCase();
  // 自定义网站统一使用通用地球图标和新窗口打开
  const customCardViews = customCards.map((card) => ({
    ...card,
    icon: Globe,
    bgColor: "bg-cyan-50 dark:bg-cyan-500/15",
    iconColor: "text-cyan-600 dark:text-cyan-400",
    frameBlocked: true,
    custom: true,
  }));
  const allCards = [...vibeCards, ...customCardViews];
  const visibleCards = allCards.filter((card) => {
    const matchesCategory = category === "全部" || card.category === category;
    const matchesKeyword = !keyword
      || card.title.toLowerCase().includes(keyword)
      || card.description.toLowerCase().includes(keyword)
      || card.category.toLowerCase().includes(keyword);
    return matchesCategory && matchesKeyword;
  });

  return (
    <div className="min-h-screen p-8" ref={containerRef}>
      {/* 页面标题 */}
      <div className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-bold text-zinc-800 dark:text-zinc-100">
          <Sparkles size={28} className="text-brand-500" strokeWidth={1.5} />
          AI学习
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          探索 AI 学习资源与教程 · 支持搜索、筛选与拖拽排序
        </p>
      </div>

      {/* 工具栏 */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                category === item
                  ? "bg-brand-500 text-white shadow-sm"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              )}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex w-full items-center gap-2 lg:w-auto">
          <div className="relative flex-1 lg:flex-none">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索资源..."
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-3 text-xs text-zinc-700 outline-none transition-colors placeholder:text-zinc-400 focus:border-brand-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 lg:w-56"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setShowAddDialog(true);
            }}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition-colors hover:bg-brand-600"
          >
            <Plus size={14} />
            添加网站
          </button>
          <button
            type="button"
            onClick={resetLayout}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RotateCcw size={14} />
            重置布局
          </button>
        </div>
      </div>

      {/* 卡片网格 */}
      <div className="relative grid max-w-7xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleCards.map((card) => {
          const position = positions[card.id] || { x: 0, y: 0 };
          return (
            <Draggable
              key={card.id}
              defaultPosition={position}
              position={position}
              onStop={(e, data) => handleDragStop(card.id, data)}
              bounds="parent"
              handle=".cursor-move"
            >
              <div className={cn("relative h-full", card.featured && "sm:col-span-2")}>
                <VibeCard
                  title={card.title}
                  description={card.description}
                  category={card.category}
                  icon={card.icon}
                  bgColor={card.bgColor}
                  iconColor={card.iconColor}
                  featured={card.featured}
                  external={card.external}
                  onDelete={card.custom ? () => handleDeleteCard(card.id) : undefined}
                  onClick={() => handleCardClick(card)}
                />
              </div>
            </Draggable>
          );
        })}
      </div>

      {visibleCards.length === 0 ? (
        <div className="mt-16 text-center text-sm text-zinc-400">
          没有找到匹配的资源，试试其他关键词或分类。
        </div>
      ) : null}

      {/* 添加自定义网站弹窗 */}
      {showAddDialog ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowAddDialog(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-100">
                <Plus size={18} className="text-brand-500" />
                添加自定义网站
              </h2>
              <button
                type="button"
                onClick={() => setShowAddDialog(false)}
                className="flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                title="关闭"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  网站名称 <span className="text-red-500">*</span>
                </span>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  placeholder="例如：我的 AI 笔记"
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-700 outline-none transition-colors placeholder:text-zinc-400 focus:border-brand-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  网站地址 <span className="text-red-500">*</span>
                </span>
                <input
                  type="text"
                  value={draft.url}
                  onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                  placeholder="例如：https://example.com"
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-700 outline-none transition-colors placeholder:text-zinc-400 focus:border-brand-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">简介（可选）</span>
                <input
                  type="text"
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  placeholder="一句话说明这个网站是做什么的"
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-700 outline-none transition-colors placeholder:text-zinc-400 focus:border-brand-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">分类</span>
                <select
                  value={draft.category}
                  onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-700 outline-none transition-colors focus:border-brand-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                >
                  {CATEGORIES.filter((item) => item !== "全部").map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>

              {formError ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
                  {formError}
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddDialog(false)}
                className="h-9 rounded-lg border border-zinc-200 px-4 text-xs text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleAddWebsite}
                className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-medium text-white transition-colors hover:bg-brand-600"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
