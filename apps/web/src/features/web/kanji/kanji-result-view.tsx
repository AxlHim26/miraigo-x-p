"use client";

import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import * as React from "react";

import { formatDuration, type KanjiLesson, type KanjiStage } from "@/features/web/kanji/kanji-learning";
import { LearnBreadcrumb, Panel, ToneBadge, ToneButton } from "@/features/web/kanji/kanji-learn-ui";
import { useLevelTone, withAlpha } from "@/features/web/kanji/kanji-tones";

type ResultProps = {
  stage: KanjiStage;
  lesson?: KanjiLesson;
  correct: number;
  total: number;
  seconds: number;
  wrong: string[];
};

function ScoreRing({ value, color, track }: { value: number; color: string; track: string }) {
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative h-[240px] w-[240px] shrink-0">
      <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="120" cy="120" r={radius} fill="none" stroke={track} strokeWidth="16" />
        <circle
          cx="120"
          cy="120"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[46px] font-bold leading-none tabular-nums text-slate-950 dark:text-white">{value}%</span>
        <span className="mt-2 text-[19px] text-slate-600 dark:text-neutral-400">Điểm số</span>
      </div>
    </div>
  );
}

function Stat({ icon, value, label, color }: { icon: React.ReactNode; value: string; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 text-center">
      <span style={{ color }}>{icon}</span>
      <span className="mt-1 text-[32px] font-bold leading-none tabular-nums text-slate-950 dark:text-white">{value}</span>
      <span className="text-[17px] text-slate-600 dark:text-neutral-400">{label}</span>
    </div>
  );
}

export default function KanjiResultView({ stage, lesson, correct, total, seconds, wrong }: ResultProps) {
  const { level } = stage;
  const { tone, isDark } = useLevelTone(level.level);
  const score = total ? Math.round((correct / total) * 100) : 0;
  const base = `level=${level.id}&stage=${stage.stage}`;
  const scope = lesson ? `Bài ${lesson.index}` : `Chặng ${stage.stage}`;
  const nextLesson = lesson ? stage.lessons.find((item) => item.index === lesson.index + 1) : undefined;
  const hasNextStage = stage.stage < stage.totalStages;

  const feedback =
    score === 100
      ? `Tuyệt vời! Bạn đã nắm chắc toàn bộ Hán tự trong ${scope.toLowerCase()}.`
      : score >= 70
        ? `Bạn đã nắm khá tốt các Hán tự trong ${lesson ? "bài" : "chặng"} này. Hãy ôn lại ${wrong.length} Hán tự chưa đúng (${wrong.join("、")}) và tiếp tục sang ${lesson ? "bài" : "chặng"} tiếp theo.`
        : `Bạn cần ôn thêm. Hãy xem lại các Hán tự ${wrong.join("、")} rồi làm lại ${lesson ? "bài" : "chặng"} này nhé.`;

  const retryHref = lesson ? `/kanji-map/quiz?${base}&lesson=${lesson.index}` : `/kanji-map/quiz?${base}`;
  const nextHref = lesson
    ? nextLesson
      ? `/kanji-map/lesson?${base}&lesson=${nextLesson.index}`
      : `/kanji-map/quiz?${base}`
    : hasNextStage
      ? `/kanji-map/stage?level=${level.id}&stage=${stage.stage + 1}`
      : `/kanji-map?level=${level.id}`;
  const nextLabel = lesson
    ? nextLesson
      ? `Tiếp tục bài ${nextLesson.index}`
      : "Luyện tập toàn chặng"
    : hasNextStage
      ? `Tiếp tục chặng ${stage.stage + 1}`
      : "Về lộ trình";

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1320px] flex-col gap-7">
      <LearnBreadcrumb
        tone={tone}
        backHref={`/kanji-map/stage?${base}`}
        items={[
          { label: `Hán Tự ${level.level}`, href: `/kanji-map?level=${level.id}` },
          { label: `Chặng ${stage.stage}`, href: `/kanji-map/stage?${base}` },
          { label: "Kết quả" },
        ]}
      />

      <header className="flex items-center gap-7">
        <ToneBadge tone={tone} className="h-[78px] w-[82px] text-[30px]">
          {level.level}
        </ToneBadge>
        <div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-slate-950 dark:text-white">
            Kết quả luyện tập — {scope}
          </h1>
          <p className="mt-1 text-[18px] text-slate-600 dark:text-neutral-400">
            {lesson
              ? `Bài luyện tập ${lesson.kanji.length} Hán tự: ${lesson.kanji.map((item) => item.glyph).join("・")}`
              : `Bài tập ôn tập ${stage.kanji.length} Hán tự của chặng ${stage.stage}`}
          </p>
        </div>
      </header>

      <Panel className="mx-auto w-full max-w-[1240px] px-6 py-10 sm:px-10">
        <div className="flex flex-col items-center gap-10 md:flex-row md:justify-around md:gap-4">
          <ScoreRing value={score} color={tone.solid} track={isDark ? "rgba(255,255,255,0.08)" : "#EDEBEB"} />
          <div className="grid w-full flex-1 grid-cols-2 divide-x divide-[var(--app-border)] md:max-w-[560px]">
            <Stat icon={<CheckBoxOutlinedIcon sx={{ fontSize: 44 }} />} value={`${correct} / ${total}`} label="Câu đúng" color={tone.solid} />
            <Stat icon={<AccessTimeRoundedIcon sx={{ fontSize: 44 }} />} value={formatDuration(seconds)} label="Thời gian học" color={tone.solid} />
          </div>
        </div>

        <div
          className="mt-10 flex gap-6 rounded-2xl px-7 py-6"
          style={{ backgroundColor: isDark ? withAlpha(tone.solid, 0.12) : withAlpha(tone.soft, 0.75) }}
        >
          <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 34, color: tone.solid }} />
          <div>
            <p className="text-[21px] font-bold text-slate-950 dark:text-white">Nhận xét</p>
            <p className="mt-1 max-w-[760px] text-[17px] leading-relaxed text-slate-700 dark:text-neutral-300">{feedback}</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-end gap-4 sm:flex-row">
          <ToneButton tone={tone} variant="neutral" href={retryHref} className="py-4 text-[19px] sm:w-[360px]">
            <ReplayRoundedIcon /> {lesson ? "Học lại bài này" : "Học lại chặng này"}
          </ToneButton>
          <ToneButton tone={tone} href={nextHref} className="py-4 text-[19px] sm:w-[380px]">
            <ArrowForwardRoundedIcon /> {nextLabel}
          </ToneButton>
        </div>
      </Panel>
    </div>
  );
}
