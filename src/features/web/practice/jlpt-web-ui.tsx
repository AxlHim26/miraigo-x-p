import type * as React from "react";
import type { JlptAttemptHistoryItem } from "@/features/practice/services/jlpt-service";
import WebLink from "@/features/web/components/web-link";
import { BackLink } from "@/features/web/components/back-link";
import { useLevelTone, withAlpha } from "@/features/web/kanji/kanji-tones";
import { cn } from "@/features/web/styles/cn";

export const LEVEL_INFO: Record<string, { name: string; glyph: string; pass: number }> = {
  N5: { name: "Cơ bản", glyph: "五", pass: 80 },
  N4: { name: "Sơ cấp", glyph: "四", pass: 90 },
  N3: { name: "Trung cấp", glyph: "三", pass: 95 },
  N2: { name: "Trung cao cấp", glyph: "二", pass: 90 },
  N1: { name: "Cao cấp", glyph: "一", pass: 100 },
};

export const jp = "font-['Noto_Sans_JP',sans-serif]";

/** Big faint level numeral in the corner of a level-coloured card. */
export function Watermark({ level, className }: { level: string; className?: string }) {
  const { tone } = useLevelTone(level);
  return (
    <span aria-hidden lang="ja" className={cn(jp, "pointer-events-none absolute select-none font-bold leading-none", className)} style={{ color: withAlpha(tone.solid, 0.12) }}>
      {LEVEL_INFO[level]?.glyph}
    </span>
  );
}

/** Score out of 180 as a thick bar, with a tick at the pass mark. */
export function ScoreBar({ level, score, className }: { level: string; score: number; className?: string }) {
  const { tone, isDark } = useLevelTone(level);
  const pass = LEVEL_INFO[level]?.pass ?? 90;
  return (
    <span className={cn("relative block h-2 rounded-full", className)} style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.85)" }}>
      <span className="block h-2 rounded-full" style={{ width: `${Math.min(100, (score / 180) * 100)}%`, backgroundColor: tone.solid }} />
      <span className="absolute -top-1 h-4 w-0.5 rounded bg-slate-500/60" style={{ left: `${(pass / 180) * 100}%` }} title={`Điểm đậu ${pass}`} />
    </span>
  );
}

const STATUS = {
  pass: { label: "Đỗ", color: "#2E7D4F", bg: "rgba(46,125,79,0.12)" },
  fail: { label: "Trượt", color: "#B23A3A", bg: "rgba(178,58,58,0.1)" },
  open: { label: "Làm tiếp", color: "var(--brand-deep)", bg: "var(--brand-soft)" },
};

function LevelChip({ level }: { level: string }) {
  const { tone } = useLevelTone(level);
  return (
    <span className="inline-flex h-7 w-10 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold" style={{ color: tone.deep, backgroundColor: tone.soft }}>
      {level}
    </span>
  );
}

/** Past attempts as a card of rows: level, title, date, score and a coloured status. */
export function AttemptList({ attempts, showLevel = true, empty }: { attempts: JlptAttemptHistoryItem[]; showLevel?: boolean; empty: string }) {
  if (attempts.length === 0) {
    return <p className="rounded-2xl border border-dashed border-[var(--app-border)] px-5 py-6 text-center text-[14px] text-slate-500 dark:text-neutral-400">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-[var(--app-border)] overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]">
      {attempts.map((attempt) => {
        const submitted = attempt.status === "SUBMITTED";
        const status = STATUS[submitted ? (attempt.passed ? "pass" : "fail") : "open"];
        return (
          <li key={attempt.attemptId}>
            <WebLink
              href={submitted ? `/practice/jlpt/attempt/${attempt.attemptId}/result` : `/practice/jlpt/attempt/${attempt.attemptId}`}
              className="flex items-center gap-4 px-5 py-3.5 text-[14px] transition hover:bg-[var(--app-surface-2)]"
            >
              {showLevel ? <LevelChip level={attempt.level} /> : null}
              <span className="min-w-0 flex-1 truncate font-medium text-slate-900 dark:text-white">{attempt.examTitle}</span>
              <span className="hidden text-slate-400 sm:block">{attempt.startedAt ? new Date(attempt.startedAt).toLocaleDateString("vi-VN") : ""}</span>
              <span className="w-16 text-right tabular-nums text-slate-700 dark:text-neutral-200">{attempt.totalScaledScore ?? "—"}/180</span>
              <span className="w-20 rounded-full py-1 text-center text-[12px] font-semibold" style={{ color: status.color, backgroundColor: status.bg }}>
                {status.label}
              </span>
            </WebLink>
          </li>
        );
      })}
    </ul>
  );
}

/** "‹ | Luyện thi JLPT › JLPT N5 › …" — the first item is the back target. */
export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  const back = [...items].reverse().find((item) => item.href);
  return (
    <nav aria-label="Đường dẫn" className="flex items-center gap-3 text-[14px]">
      {back?.href ? (
        <BackLink href={back.href} className="self-center" />
      ) : null}
      <ol className="flex min-w-0 items-center gap-2">
        {items.map((item, index) => (
          <li key={item.label} className="flex min-w-0 items-center gap-2">
            {index ? <span aria-hidden className="text-slate-300">›</span> : null}
            {item.href ? (
              <WebLink href={item.href} className="truncate text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white">
                {item.label}
              </WebLink>
            ) : (
              <span aria-current="page" className="truncate font-semibold text-slate-900 dark:text-white">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Section heading with a short brand underline over a hairline, as in the design. */
export function SectionTitle({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <div className="relative mb-4 border-b border-[var(--app-border)] pb-3">
      <h2 id={id} className="text-[22px] font-bold tracking-tight text-slate-950 dark:text-white">
        {children}
      </h2>
      <span aria-hidden className="absolute -bottom-px left-0 h-0.5 w-14 rounded bg-[var(--brand)]" />
    </div>
  );
}

/** Rounded tinted square holding an icon or a short mark. */
export function IconTile({ children, size = 48 }: { children: React.ReactNode; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-deep)]"
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}
