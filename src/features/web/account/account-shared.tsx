import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import * as React from "react";

import { BackLink } from "@/features/web/components/back-link";
import WebLink from "@/features/web/components/web-link";
import { cn } from "@/features/web/styles/cn";

/** Page frame for the pages under Cá nhân: back link, title, one column. */
export function SubPage({ title, subtitle, back = { href: "/account", label: "Cá nhân" }, wide, action, children }: {
  title: React.ReactNode; subtitle?: React.ReactNode; back?: { href: string; label: string };
  /** Pages with two columns use the full content width. */
  wide?: boolean; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className={cn("mg-reset mx-auto flex w-full flex-col gap-5 pb-12", wide ? "max-w-[1120px]" : "max-w-[760px]")}>
      <BackLink href={back.href} label={back.label} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">{title}</h1>
          {subtitle ? <div className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">{subtitle}</div> : null}
        </div>
        {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
      </div>
      {children}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5", className)}>{children}</section>;
}

export function PanelTitle({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">{children}</h2>
      {hint ? <span className="text-[13px] text-slate-500 dark:text-neutral-400">{hint}</span> : null}
    </div>
  );
}

export function LinkRow({ href, title, subtitle }: { href: string; title: string; subtitle?: string }) {
  return (
    <WebLink href={href} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-white/5">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium text-slate-900 dark:text-white">{title}</span>
        {subtitle ? <span className="block truncate text-[13px] text-slate-500 dark:text-neutral-400">{subtitle}</span> : null}
      </span>
      <ChevronRightRoundedIcon fontSize="small" className="text-slate-400" />
    </WebLink>
  );
}

export function Bar({ value, className }: { value: number; className?: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
      className={cn("h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10", className)}>
      <div className="h-full rounded-full bg-[var(--brand)]" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Segments<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="tablist" className="flex w-fit flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
      {options.map((option) => (
        <button key={option} type="button" role="tab" aria-selected={value === option} onClick={() => onChange(option)}
          className={cn("rounded-lg px-3.5 py-1.5 text-[14px] font-medium transition",
            value === option ? "bg-[var(--app-surface)] text-slate-900 shadow-sm dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-neutral-400")}>
          {option}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-[var(--app-border)] px-5 py-8 text-center text-[14px] text-slate-500 dark:text-neutral-400">{children}</p>
  );
}

export function Choices<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-medium text-slate-600 dark:text-neutral-300">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}
            className={cn("h-9 rounded-lg border px-3.5 text-[14px] font-medium transition",
              value === option
                ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-white/10 dark:text-[var(--brand)]"
                : "border-[var(--app-border)] text-slate-600 hover:border-[var(--brand-border)] dark:text-neutral-300")}>
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-[15px] text-slate-900 outline-none transition focus:border-[var(--brand)] dark:text-white";
export const secondaryButton =
  "inline-flex h-10 items-center justify-center rounded-lg border border-[var(--app-border)] px-4 text-[14px] font-semibold text-slate-700 transition hover:border-[var(--brand-border)] disabled:opacity-50 dark:text-neutral-200";
export const primaryButton =
  "inline-flex h-10 items-center justify-center rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-60";
