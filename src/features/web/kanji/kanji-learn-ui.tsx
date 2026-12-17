import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import * as React from "react";

import { BackLink } from "@/features/web/components/back-link";
import WebLink from "@/features/web/components/web-link";
import type { LevelTone } from "@/features/web/kanji/kanji-tones";
import { withAlpha } from "@/features/web/kanji/kanji-tones";
import { cn } from "@/features/web/styles/cn";

export type Crumb = { label: string; href?: string };

export function LearnBreadcrumb({ items, backHref, tone }: { items: Crumb[]; backHref: string; tone: LevelTone }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[15px] text-slate-600 dark:text-neutral-400">
      <BackLink href={backHref} className="mr-1 self-center" />
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <React.Fragment key={item.label}>
            {isLast || !item.href ? (
              <span className={cn(isLast && "font-semibold")} style={isLast ? { color: tone.deep } : undefined} aria-current={isLast ? "page" : undefined}>
                {item.label}
              </span>
            ) : (
              <WebLink href={item.href} className="transition hover:text-slate-900 dark:hover:text-white">
                {item.label}
              </WebLink>
            )}
            {!isLast ? <ChevronRightRoundedIcon fontSize="small" className="text-slate-400" /> : null}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function ToneBadge({ tone, children, className }: { tone: LevelTone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn("flex shrink-0 flex-col items-center justify-center rounded-[18px] font-bold", className)}
      style={{ color: tone.deep, backgroundColor: withAlpha(tone.solid, 0.13) }}
    >
      {children}
    </span>
  );
}

type ButtonProps = {
  tone: LevelTone;
  children: React.ReactNode;
  className?: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "solid" | "outline" | "neutral";
};

export function ToneButton({ tone, children, className, href, onClick, disabled, variant = "solid" }: ButtonProps) {
  const base = cn(
    "inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-3 text-base font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
    variant === "solid" && "text-white hover:brightness-[1.06] active:brightness-95",
    variant === "outline" && "border-[1.5px] bg-[var(--app-surface)] hover:brightness-[0.98]",
    variant === "neutral" &&
      "border border-[var(--app-border)] bg-[var(--app-surface)] text-slate-800 hover:bg-[var(--app-surface-2)] dark:text-neutral-100",
    className,
  );
  const style: React.CSSProperties =
    variant === "solid"
      ? { backgroundColor: tone.solid, boxShadow: `0 14px 28px -18px ${withAlpha(tone.solid, 0.9)}` }
      : variant === "outline"
        ? { borderColor: tone.solid, color: tone.deep }
        : {};

  if (href && !disabled) {
    return (
      <WebLink href={href} className={base} style={style}>
        {children}
      </WebLink>
    );
  }
  return (
    <button type="button" className={base} style={style} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[0_18px_40px_-36px_rgba(15,23,42,0.45)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ProgressTrack({ tone, value, className }: { tone: LevelTone; value: number; className?: string }) {
  return (
    <div className={cn("h-3 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10", className)}>
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${value}%`, background: `linear-gradient(90deg, ${tone.deep}, ${tone.solid})` }}
      />
    </div>
  );
}

export function NotFoundStage() {
  return (
    <div className="mg-reset mx-auto mt-16 max-w-md text-center">
      <p className="text-lg font-semibold">Không tìm thấy chặng học này.</p>
      <WebLink href="/kanji-map" className="mt-3 inline-block text-sm font-semibold underline">
        Về lộ trình
      </WebLink>
    </div>
  );
}
