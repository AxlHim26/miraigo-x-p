"use client";

import * as React from "react";

import { useRouter } from "@/features/web/components/web-router";
import { buildQuiz, type KanjiLesson, type KanjiStage, lessonKey, stageKey } from "@/features/web/kanji/kanji-learning";
import { LearnBreadcrumb } from "@/features/web/kanji/kanji-learn-ui";
import { useKanjiProgressStore } from "@/features/web/kanji/kanji-progress-store";
import { useLevelTone } from "@/features/web/kanji/kanji-tones";
import { cn } from "@/features/web/styles/cn";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const CORRECT = { fg: "#2E7D4F", bg: "#EAF6EE", border: "#8CCBA4" };
const WRONG = { fg: "#B23A3A", bg: "#FBEAEA", border: "#E3A1A1" };

export default function KanjiQuizView({ stage, lesson }: { stage: KanjiStage; lesson?: KanjiLesson }) {
  const { level } = stage;
  const { tone } = useLevelTone(level.level);
  const router = useRouter();
  const recordLesson = useKanjiProgressStore((state) => state.recordLesson);
  const recordStage = useKanjiProgressStore((state) => state.recordStage);

  const [questions] = React.useState(() => buildQuiz(stage, lesson));
  const [startedAt] = React.useState(() => Date.now());
  const [index, setIndex] = React.useState(0);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [checked, setChecked] = React.useState(false);
  const [wrong, setWrong] = React.useState<string[]>([]);

  const question = questions[index];
  const base = `level=${level.id}&stage=${stage.stage}`;
  const isCorrect = checked && selected === question?.answer;


  const submit = () => {
    if (!question || !selected) return;
    if (!checked) {
      setChecked(true);
      if (selected !== question.answer) setWrong((items) => [...items, question.kanji.glyph]);
      return;
    }

    if (index < questions.length - 1) {
      setIndex(index + 1);
      setSelected(null);
      setChecked(false);
      return;
    }

    const wrongGlyphs = [...new Set(wrong)];
    const correct = questions.length - wrong.length;
    const score = Math.round((correct / questions.length) * 100);
    if (lesson) recordLesson(lessonKey(level.id, stage.stage, lesson.index), score);
    else recordStage(stageKey(level.id, stage.stage), score);

    const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const params = new URLSearchParams({
      level: level.id,
      stage: String(stage.stage),
      correct: String(correct),
      total: String(questions.length),
      time: String(seconds),
      wrong: wrongGlyphs.join(""),
      ...(lesson ? { lesson: String(lesson.index) } : {}),
    });
    router.replace(`/kanji-map/result?${params.toString()}`);
  };

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!question) return;
      const number = Number(event.key);
      if (!checked && number >= 1 && number <= question.options.length) setSelected(question.options[number - 1]!);
      else if (event.key === "Enter" && selected) {
        event.preventDefault();
        submit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!question) return null;

  const readingHint = question.kanji.on.split(",")[0]?.trim() || question.kanji.kun.split(",")[0]?.trim();
  const feedback = isCorrect ? CORRECT : WRONG;

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[600px] flex-col pb-12">
      <LearnBreadcrumb
        tone={tone}
        backHref={lesson ? `/kanji-map/lesson?${base}&lesson=${lesson.index}` : `/kanji-map/stage?${base}`}
        items={[
          { label: `Hán Tự ${level.level}`, href: `/kanji-map?level=${level.id}` },
          { label: `Chặng ${stage.stage}`, href: `/kanji-map/stage?${base}` },
          { label: lesson ? `Bài ${lesson.index}` : "Luyện tập toàn chặng" },
        ]}
      />

      <div className="mt-6 flex items-center justify-between text-[13px] text-slate-500 dark:text-neutral-400">
        <span>{lesson ? "Luyện tập" : "Ôn tập chặng"}</span>
        <span className="tabular-nums">
          {index + 1} / {questions.length}
        </span>
      </div>
      <div className="mt-2 h-px bg-[var(--app-border)]" aria-hidden="true">
        <div
          className="h-px transition-[width] duration-300"
          style={{ width: `${((index + (checked ? 1 : 0)) / questions.length) * 100}%`, backgroundColor: tone.solid }}
        />
      </div>

      <h1 className="mt-10 text-[17px] text-slate-600 dark:text-neutral-400">{question.prompt}</h1>
      <p lang="ja" className={`${jp} mt-4 text-[96px] leading-none text-slate-950 dark:text-white`}>
        {question.kanji.glyph}
      </p>

      <div role="radiogroup" aria-label="Các đáp án" className="mt-10 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
        {question.options.map((option, optionIndex) => {
          const isSelected = selected === option;
          const showCorrect = checked && option === question.answer;
          const showWrong = checked && isSelected && option !== question.answer;
          const color = showCorrect ? CORRECT.fg : showWrong ? WRONG.fg : isSelected ? tone.deep : undefined;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-label={option}
              aria-checked={isSelected}
              disabled={checked}
              onClick={() => setSelected(option)}
              className={cn(
                "flex w-full items-center gap-5 border-l-2 py-4 pl-4 pr-2 text-left text-[18px] transition",
                isSelected || showCorrect ? "" : "border-transparent",
                !checked && !isSelected && "hover:bg-[var(--app-surface-2)]",
                checked && !showCorrect && !showWrong && "opacity-40",
                !color && "text-slate-900 dark:text-neutral-100",
              )}
              style={{ color, borderLeftColor: color }}
            >
              <span className="w-4 text-[13px] tabular-nums text-slate-400">{optionIndex + 1}</span>
              <span className={cn("flex-1", (isSelected || showCorrect) && "font-semibold")}>{option}</span>
              {showCorrect ? <span className="text-[13px]">Đúng</span> : null}
              {showWrong ? <span className="text-[13px]">Sai</span> : null}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex min-h-[48px] items-start justify-between gap-6">
        <p role="status" className={`${jp} text-[15px] leading-relaxed text-slate-600 dark:text-neutral-400`}>
          {checked ? (
            <>
              <span className="font-semibold" style={{ color: feedback.fg }}>
                {isCorrect ? "Chính xác." : "Chưa đúng."}
              </span>{" "}
              {question.kanji.glyph}
              {readingHint ? ` (${readingHint})` : ""}{" "}
              {question.kind === "meaning"
                ? `nghĩa là “${question.kanji.meaning}”.`
                : `đọc Hán Việt là “${question.kanji.sino}”, nghĩa là “${question.kanji.shortMeaning}”.`}
            </>
          ) : (
            <span className="text-[13px] text-slate-400">Phím 1–4 để chọn · Enter để trả lời</span>
          )}
        </p>
        <button
          type="button"
          onClick={submit}
          disabled={!selected}
          className="shrink-0 rounded-lg px-5 py-2.5 text-[15px] font-semibold text-white transition disabled:opacity-30"
          style={{ backgroundColor: tone.solid }}
        >
          {checked ? (index < questions.length - 1 ? "Tiếp tục →" : "Xem kết quả →") : "Trả lời"}
        </button>
      </div>
    </div>
  );
}
