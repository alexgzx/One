"use client";

import { cn } from "@/shared/utils/cn";

/**
 * Card — magpie-inspired rounded card
 * .5px hairline border, soft layered shadow, generous 12px radius,
 * hover lifts with brand-tinted glow
 */
export default function Card({
  children,
  title,
  subtitle,
  icon,
  action,
  padding = "md",
  hover = false,
  elev = false,
  className,
  ...props
}) {
  const paddings = {
    none: "",
    xs: "p-3",
    sm: "p-4",
    md: "p-5",
    lg: "p-7",
  };

  return (
    <div
      className={cn(
        "relative bg-surface rounded-[12px]",
        "border-[0.5px] border-border-subtle",
        "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_0_0_0.5px_rgba(0,0,0,0.03)]",
        "hover:border-[var(--color-border)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.06),0_0_0_0.5px_rgba(0,0,0,0.05)]",
        "transition-all duration-200 ease-out",
        elev && "shadow-[0_16px_44px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)]",
        hover && "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-4px_rgba(79,70,229,0.15),0_0_0_0.5px_rgba(0,0,0,0.05)]",
        paddings[padding],
        className
      )}
      {...props}
    >
      {(title || action) && (
        <div className="flex items-center justify-between mb-3.5 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="flex items-center justify-center size-8 rounded-lg bg-brand-500/10 text-brand-500 border border-brand-500/15">
                <span className="material-symbols-outlined text-[16px]">{icon}</span>
              </div>
            )}
            <div>
              {title && (
                <h3 className="text-text-main font-semibold tracking-tight text-[13.5px] leading-tight">{title}</h3>
              )}
              {subtitle && (
                <p className="text-[11.5px] text-text-muted mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {action}
        </div>
      )}
      <div>{children}</div>
    </div>
  );
}

Card.Section = function CardSection({ children, className, ...props }) {
  return (
    <div
      className={cn(
        "p-3.5 rounded-[10px]",
        "bg-bg border-[0.5px] border-border-subtle",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

Card.Row = function CardRow({ children, className, ...props }) {
  return (
    <div
      className={cn(
        "p-2.5 -mx-2.5 px-2.5 transition-colors duration-100",
        "border-b border-border-subtle/70 last:border-b-0",
        "hover:bg-surface-2/60",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

Card.ListItem = function CardListItem({
  children,
  actions,
  className,
  ...props
}) {
  return (
    <div
      className={cn(
        "group flex items-center justify-between p-2.5 -mx-2.5 px-2.5 rounded-md transition-colors duration-100",
        "hover:bg-surface-2/60",
        className
      )}
      {...props}
    >
      <div className="flex-1 min-w-0">{children}</div>
      {actions && (
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          {actions}
        </div>
      )}
    </div>
  );
};
