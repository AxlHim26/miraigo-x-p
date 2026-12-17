import * as React from "react";

import SidebarItem from "@/features/web/layout/sidebar-item";
import type { NavSection } from "@/features/web/layout/navigation";
import { cn } from "@/features/web/styles/cn";
type SidebarSectionProps = {
  section: NavSection;
  activeId?: string;
  onItemClick?: (id: string) => void;
};

function SidebarSection({ section, activeId, onItemClick }: SidebarSectionProps) {
  const titleStyle = section.titleStyle ?? "upper";
  const iconTone = titleStyle === "upper" ? "text-slate-400" : "text-slate-500";
  const shouldBoldItems = section.id === "vocabulary-library" || section.id === "kanji-library";
  return (
    <div className="space-y-2">
      {section.title && (
        <div
          className={cn(
            "flex items-center gap-3 px-4 pt-1",
            titleStyle === "upper"
              ? "text-[13px] font-medium text-slate-500 dark:text-[var(--app-muted)]"
              : "text-[12px] font-semibold text-slate-600",
          )}
        >
          <span className="flex shrink-0 items-center gap-2">
            {section.icon && <span className={iconTone}>{section.icon}</span>}
            <span>{section.title}</span>
          </span>
          {titleStyle === "upper" && !section.meta ? (
            <span aria-hidden="true" className="h-px flex-1 bg-[var(--app-border)]" />
          ) : null}
          {section.meta && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-medium text-slate-500 dark:border-[#3A4658] dark:bg-[#1A2231] dark:text-[#A7B0BC]">
              {section.meta}
            </span>
          )}
        </div>
      )}
      <div className="space-y-1">
        {section.items.map((item) => {
          const isActive = item.href ? activeId === item.href : activeId === item.id;
          return (
            <SidebarItem
              key={item.id}
              item={item}
              active={Boolean(isActive)}
              forceBold={shouldBoldItems}
              {...(onItemClick ? { onClick: onItemClick } : {})}
            />
          );
        })}
      </div>
    </div>
  );
}

export default React.memo(SidebarSection);
