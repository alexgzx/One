"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useEffect } from "react";
import { cn } from "@/shared/utils/cn";
import { Cable, Server, BarChart3, Sparkles, ScrollText } from "lucide-react";

/**
 * TopNav — magpie-style top-centered segmented tab navigation
 * Clean, logo-less, settings-less
 */

const NAV_TABS = [
  { href: "/dashboard/endpoint", id: "endpoint", label: "API 设置", icon: Cable },
  { href: "/dashboard/providers", id: "providers", label: "提供商", icon: Server },
  { href: "/dashboard/usage", id: "usage", label: "使用情况", icon: BarChart3 },
  { href: "/dashboard/console-log", id: "console-log", label: "日志", icon: ScrollText },
  { href: "/dashboard/vibe-coding", id: "vibe-coding", label: "AI 学习", icon: Sparkles },
];

export default function TopNav() {
  const pathname = usePathname();
  const thumbRef = useRef(null);
  const tabRefs = useRef({});

  const activeTab = NAV_TABS.find((t) =>
    pathname === t.href || pathname.startsWith(t.href + "/")
  ) || NAV_TABS[0];

  // Animate thumb with spring-ish easing
  useEffect(() => {
    const el = tabRefs.current[activeTab.id];
    if (!el || !thumbRef.current) return;
    const parent = el.parentElement;
    if (!parent) return;
    const parentRect = parent.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    thumbRef.current.style.width = elRect.width + "px";
    thumbRef.current.style.transform = `translateX(${elRect.left - parentRect.left}px)`;
  }, [activeTab.id]);

  return (
    <header
      className="flex items-center h-[50px] px-5 border-b border-border-subtle/60 bg-bg/80 backdrop-blur-md sticky top-0 z-50"
      style={{ flexShrink: 0 }}
    >
      {/* Centered rounded segmented tabs */}
      <nav className="flex-1 flex justify-center">
        <div
          className="relative inline-flex items-center p-1 rounded-2xl bg-surface-2/70 backdrop-blur border border-border-subtle shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.02)]"
        >
          {/* Animated pill thumb */}
          <div
            ref={thumbRef}
            className="absolute top-1 bottom-1 left-0 rounded-xl bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.1),0_0_0_0.5px_rgba(0,0,0,0.06)] transition-[width,transform] duration-300 cubic-bezier(0.34,1.56,0.64,1)"
            style={{ width: 0 }}
          />
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab.id;
            return (
              <Link
                key={tab.id}
                ref={(el) => { tabRefs.current[tab.id] = el; }}
                href={tab.href}
                className={cn(
                  "relative z-[1] inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap",
                  isActive
                    ? "text-text"
                    : "text-text-muted hover:text-text-main hover:bg-surface/40"
                )}
              >
                <Icon size={13} strokeWidth={1.8} className={isActive ? "text-brand-500" : ""} />
                {tab.label}
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-500 shadow-[0_0_6px_2px_rgba(79,70,229,0.4)]" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
