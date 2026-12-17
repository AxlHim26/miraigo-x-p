"use client";

import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import * as React from "react";

import KanjiDetailDialog from "@/features/web/kanji/kanji-detail-dialog";
import type { KanjiLesson, KanjiStage } from "@/features/web/kanji/kanji-learning";
import { LearnBreadcrumb, Panel, ToneBadge, ToneButton } from "@/features/web/kanji/kanji-learn-ui";
import { useLevelTone } from "@/features/web/kanji/kanji-tones";

const jp = "font-['Noto_Sans_JP',sans-serif]";

export default function KanjiLessonView({ stage, lesson }: { stage: KanjiStage; lesson: KanjiLesson }) {
  const { level } = stage;
  const { tone } = useLevelTone(level.level);
  const base = `level=${level.id}&stage=${stage.stage}`;
  const minutes = lesson.kanji.length * 4;
  const [open, setOpen] = React.useState<string>();

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1320px] flex-col gap-7">
      <LearnBreadcrumb
        tone={tone}
        backHref={`/kanji-map/stage?${base}`}
        items={[
          { label: `Hán Tự ${level.level}`, href: `/kanji-map?level=${level.id}` },
          { label: `Chặng ${stage.stage}`, href: `/kanji-map/stage?${base}` },
          { label: `Bài ${lesson.index}` },
        ]}
      />

      <header className="flex items-center gap-11 border-b border-[var(--app-border)] pb-7">
        <ToneBadge tone={tone} className="h-[92px] w-[100px] gap-1">
          <span className="text-[15px] font-semibold">Chặng {stage.stage}</span>
          <span className="text-[24px] text-slate-900 dark:text-white">Bài {lesson.index}</span>
        </ToneBadge>
        <div className="min-w-0">
          <h1 className={`${jp} text-[42px] font-bold leading-tight tracking-wide text-slate-950 dark:text-white`}>
            {lesson.kanji.map((item) => item.glyph).join(" ・ ")}
          </h1>
          <p className="mt-1 text-[18px] text-slate-600 dark:text-neutral-400">
            Học các Hán tự: {lesson.kanji.map((item) => item.shortMeaning).join(", ")}.
          </p>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,380px)]">
        <div className="grid content-start gap-4 sm:grid-cols-2">
          {lesson.kanji.map((item) => (
            <button key={item.glyph} type="button" onClick={() => setOpen(item.glyph)} className="group block w-full text-left">
              <Panel className="flex gap-5 p-5 transition duration-200 group-hover:-translate-y-0.5">
                <span
                  className={`${jp} flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-2xl text-[46px] text-slate-950 dark:text-white`}
                  style={{ backgroundColor: tone.soft }}
                >
                  {item.glyph}
                </span>
                <dl className="min-w-0 space-y-1 text-[14px] text-slate-600 dark:text-neutral-400">
                  <dt className="sr-only">Âm Hán Việt</dt>
                  <dd className="text-[17px] font-bold uppercase tracking-wide" style={{ color: tone.deep }}>
                    {item.sino}
                  </dd>
                  <dt className="sr-only">Nghĩa</dt>
                  <dd className="text-[15px] text-slate-900 dark:text-neutral-100">{item.meaning}</dd>
                  <dd className={jp}>
                    <span className="font-semibold">On:</span> {item.on || "—"}
                  </dd>
                  <dd className={jp}>
                    <span className="font-semibold">Kun:</span> {item.kun || "—"}
                  </dd>
                  <dd>{item.strokes} nét</dd>
                </dl>
              </Panel>
            </button>
          ))}
        </div>

        <aside>
          <Panel className="px-7 py-6 lg:sticky lg:top-0">
            <div className="flex items-center gap-3 text-[17px] font-semibold text-slate-700 dark:text-neutral-300">
              <AccessTimeRoundedIcon fontSize="small" /> Thời lượng dự kiến
            </div>
            <p className="mt-2 text-[28px] font-bold tabular-nums" style={{ color: tone.deep }}>
              {minutes} – {minutes + 5} phút
            </p>
            <ToneButton
              tone={tone}
              href={`/kanji-map/quiz?${base}&lesson=${lesson.index}`}
              className="mt-6 w-full py-4 text-[19px]"
            >
              <PlayArrowRoundedIcon /> Bắt đầu luyện tập
            </ToneButton>
          </Panel>
        </aside>
      </div>
      {open ? <KanjiDetailDialog glyph={open} onClose={() => setOpen(undefined)} onSelect={setOpen} /> : null}
    </div>
  );
}
