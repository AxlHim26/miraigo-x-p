"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import FormatListBulletedRoundedIcon from "@mui/icons-material/FormatListBulletedRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import * as React from "react";

import WebLink from "@/features/web/components/web-link";
import { type KanjiStage, lessonKey, stageKey } from "@/features/web/kanji/kanji-learning";
import { LearnBreadcrumb, ProgressTrack, ToneBadge, ToneButton } from "@/features/web/kanji/kanji-learn-ui";
import { useKanjiProgressStore } from "@/features/web/kanji/kanji-progress-store";
import { type LevelTone, useLevelTone, withAlpha } from "@/features/web/kanji/kanji-tones";
import { cn } from "@/features/web/styles/cn";

function ObjectiveCheck({ checked, tone, children }: { checked: boolean; tone: LevelTone; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-[15px] text-slate-800 dark:text-neutral-200">
      <span
        aria-hidden="true"
        className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] text-white"
        style={checked ? { backgroundColor: tone.solid, borderColor: tone.solid } : { borderColor: "rgba(100,116,139,0.55)" }}
      >
        {checked ? <CheckRoundedIcon sx={{ fontSize: 14 }} /> : null}
      </span>
      <span>{children}</span>
      <span className="sr-only">{checked ? "(đã xong)" : "(chưa xong)"}</span>
    </li>
  );
}

export default function KanjiStageView({ stage }: { stage: KanjiStage }) {
  const { level, lessons, kanji } = stage;
  const { tone, isDark } = useLevelTone(level.level);
  const lessonScores = useKanjiProgressStore((state) => state.lessons);
  const stageScore = useKanjiProgressStore((state) => state.stages[stageKey(level.id, stage.stage)]);

  const isDone = (index: number) => lessonScores[lessonKey(level.id, stage.stage, index)] !== undefined;
  const doneCount = lessons.filter((lesson) => isDone(lesson.index)).length;
  const progress = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;
  const nextLesson = lessons.find((lesson) => !isDone(lesson.index)) ?? lessons[0];
  const base = `level=${level.id}&stage=${stage.stage}`;
  const first = kanji[0]?.glyph ?? "";
  const last = kanji[kanji.length - 1]?.glyph ?? "";
  const lastIndex = stage.firstIndex + kanji.length - 1;

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1320px] flex-col gap-7">
      <LearnBreadcrumb
        tone={tone}
        backHref={`/kanji-map?level=${level.id}`}
        items={[
          { label: `Hán Tự ${level.level}`, href: `/kanji-map?level=${level.id}` },
          { label: `Chặng ${stage.stage}` },
        ]}
      />

      <header className="flex items-center gap-7 border-b border-[var(--app-border)] pb-6">
        <ToneBadge tone={tone} className="h-[84px] w-[84px] text-[32px]">
          {level.level}
        </ToneBadge>
        <span aria-hidden="true" className="h-16 w-px bg-[var(--app-border)]" />
        <div className="min-w-0">
          <h1 className="text-[34px] font-bold leading-tight tracking-tight text-slate-950 dark:text-white">
            Chặng {stage.stage}
          </h1>
          <p className="mt-1 text-[17px] text-slate-600 dark:text-neutral-400">
            {stage.stage === 1
              ? `Nắm vững ${kanji.length} Hán tự đầu tiên và cách sử dụng cơ bản.`
              : `Nắm vững ${kanji.length} Hán tự (chữ ${stage.firstIndex}–${lastIndex}) và cách sử dụng cơ bản.`}
          </p>
        </div>
      </header>

      <section className="grid gap-6 border-b border-[var(--app-border)] pb-7 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,0.75fr)] md:items-center">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-7 gap-y-1">
            <span className="text-[15px] font-medium text-slate-700 dark:text-neutral-300">Tiến độ chặng</span>
            <span className="text-[38px] font-bold leading-none tabular-nums" style={{ color: tone.deep }}>
              {progress}%
            </span>
            <span className="text-[15px] text-slate-600 tabular-nums dark:text-neutral-400">
              {doneCount} / {lessons.length} bài học
            </span>
          </div>
          <ProgressTrack tone={tone} value={progress} className="mt-4 h-4" />
        </div>
        <span aria-hidden="true" className="hidden h-16 w-px bg-[var(--app-border)] md:block" />
        <div>
          <p className="mb-2.5 text-[15px] font-medium text-slate-700 dark:text-neutral-300">Mục tiêu</p>
          <ul className="space-y-2">
            <ObjectiveCheck tone={tone} checked={doneCount === lessons.length}>
              Học {kanji.length} Hán tự ( {first} ～ {last} )
            </ObjectiveCheck>
            <ObjectiveCheck tone={tone} checked={stageScore !== undefined}>
              Hoàn thành tất cả bài luyện tập
            </ObjectiveCheck>
          </ul>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,410px)]">
        <section aria-labelledby="lesson-list-title">
          <h2 id="lesson-list-title" className="mb-4 text-[22px] font-bold text-slate-950 dark:text-white">
            Danh sách bài học
          </h2>
          <ol className="space-y-2.5">
            {lessons.map((lesson) => {
              const active = lesson.index === nextLesson?.index;
              const done = isDone(lesson.index);
              return (
                <li key={lesson.index}>
                  <WebLink
                    href={`/kanji-map/lesson?${base}&lesson=${lesson.index}`}
                    className={cn(
                      "group flex items-center gap-6 rounded-[18px] border px-6 py-3.5 transition duration-200 hover:-translate-y-px",
                      !active && "border-[var(--app-border)] bg-[var(--app-surface)] hover:shadow-[0_14px_28px_-24px_rgba(15,23,42,0.5)]",
                    )}
                    style={
                      active
                        ? { backgroundColor: isDark ? withAlpha(tone.solid, 0.16) : tone.soft, borderColor: withAlpha(tone.solid, 0.18) }
                        : undefined
                    }
                  >
                    <span
                      className="flex h-14 w-[72px] shrink-0 items-center justify-center rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] font-['Noto_Sans_JP',sans-serif] text-[28px] text-slate-900 dark:text-white"
                      style={active ? { backgroundColor: isDark ? "#2b2b2b" : "#fff" } : undefined}
                    >
                      {lesson.kanji[0]?.glyph}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[19px] font-bold text-slate-950 dark:text-white">
                        Bài {lesson.index}: {lesson.kanji.map((item) => item.glyph).join("・")}
                      </span>
                      <span className="mt-0.5 block truncate text-[15px] text-slate-500 dark:text-neutral-400">
                        {lesson.kanji.map((item) => item.shortMeaning).join(", ")}
                      </span>
                    </span>
                    {done ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{ color: tone.deep, backgroundColor: withAlpha(tone.solid, 0.12) }}
                      >
                        <CheckRoundedIcon sx={{ fontSize: 14 }} /> Đã học
                      </span>
                    ) : null}
                    <ChevronRightRoundedIcon className="text-slate-500 transition group-hover:translate-x-0.5" />
                  </WebLink>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="flex flex-col gap-4 lg:pt-[52px]">
          <ToneButton tone={tone} href={`/kanji-map/lesson?${base}&lesson=${nextLesson?.index ?? 1}`} className="py-4 text-[19px]">
            <PlayArrowRoundedIcon /> {doneCount > 0 && doneCount < lessons.length ? "Học tiếp" : "Bắt đầu học"}
          </ToneButton>
          <ToneButton tone={tone} variant="outline" href={`/kanji-map/quiz?${base}`} className="py-3.5 text-[17px]">
            <FormatListBulletedRoundedIcon /> Luyện tập toàn chặng
          </ToneButton>

        </aside>
      </div>
    </div>
  );
}
