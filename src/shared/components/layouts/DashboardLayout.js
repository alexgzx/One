"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useNotificationStore } from "@/store/notificationStore";
import TopNav from "../TopNav";

function getToastStyle(type) {
  if (type === "success") {
    return {
      wrapper: "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400",
      icon: "check_circle",
    };
  }
  if (type === "error") {
    return {
      wrapper: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
      icon: "error",
    };
  }
  if (type === "warning") {
    return {
      wrapper: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      icon: "warning",
    };
  }
  return {
    wrapper: "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    icon: "info",
  };
}

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const notifications = useNotificationStore((state) => state.notifications);
  const removeNotification = useNotificationStore((state) => state.removeNotification);

  // 路由变化时自动关闭 Electron BrowserView
  useEffect(() => {
    const electronAPI = typeof window !== "undefined" ? window.electronAPI : null;
    if (!electronAPI) return;
    if (!pathname.startsWith("/dashboard/vibe-coding/viewer")) {
      electronAPI.closeBrowserView?.().catch(() => {});
    }
  }, [pathname]);

  // 面板活跃时定时 ping，防止闲置自动销毁
  useEffect(() => {
    const electronAPI = typeof window !== "undefined" ? window.electronAPI : null;
    if (!electronAPI?.pingActivity) return;
    electronAPI.pingActivity().catch(() => {});
    const interval = setInterval(() => {
      electronAPI.pingActivity().catch(() => {});
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // 内嵌查看器和聊天页需要铺满窗口，不套页面内边距和最大宽度
  const isFullBleed =
    pathname === "/dashboard/basic-chat" ||
    pathname.startsWith("/dashboard/vibe-coding/viewer");

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-bg">
      {/* TopNav — magpie-style segmented tabs */}
      <TopNav />

      {/* Toast stack */}
      <div className="fixed top-12 right-4 z-[80] flex w-[min(92vw,380px)] flex-col gap-2">
        {notifications.map((n) => {
          const style = getToastStyle(n.type);
          return (
            <div
              key={n.id}
              className={`rounded-lg border px-3 py-2 shadow-[var(--shadow-card)] backdrop-blur-sm bg-surface/95 ${style.wrapper}`}
            >
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] leading-5">{style.icon}</span>
                <div className="min-w-0 flex-1">
                  {n.title ? <p className="text-xs font-semibold mb-0.5">{n.title}</p> : null}
                  <p className="text-xs whitespace-pre-wrap break-words">{n.message}</p>
                </div>
                {n.dismissible ? (
                  <button
                    type="button"
                    onClick={() => removeNotification(n.id)}
                    className="text-current/70 hover:text-current"
                    aria-label="Dismiss notification"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main content — no more Sidebar */}
      <main className="flex-1 overflow-y-auto">
        <div className={`${isFullBleed ? "h-full" : "p-6 lg:p-8"}`}>
          <div className={`${isFullBleed ? "w-full h-full flex flex-col" : "max-w-7xl mx-auto"}`}>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
