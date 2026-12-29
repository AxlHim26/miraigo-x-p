import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import * as React from "react";

import {
  grammarExercises, grammarKindInfo, grammarKinds, gradeGrammar, grammarAnswerText,
  type GrammarAnswer, type GrammarKind, type GrammarQuestion,
} from "@/features/grammar/data/grammar-exercises";
import { useGrammarStudy } from "@/features/grammar/hooks/use-grammar-study";
import type { GrammarPoint } from "@/features/grammar/types/catalog";
import { cn } from "@/features/web/styles/cn";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const primary = "inline-flex h-10 items-center justify-center rounded-lg px-4 text-[14px] font-semibold text-white transition disabled:opacity-40";
const secondary = "inline-flex h-10 items-center justify-center rounded-lg border border-[var(--app-border)] px-4 text-[14px] font-semibold text-slate-700 transition hover:bg-[var(--app-surface-2)] dark:text-neutral-200";

/** Kinds of exercise this point has questions for. */
export function practiceKinds(point: GrammarPoint) {
  return grammarKinds.map((kind) => ({ kind, count: grammarExercises(point, kind).length })).filter((item) => item.count > 0);
}

/** Tiles shown in a fixed shuffled order, so the answer is not the order on screen. */
function shuffledOrder(length: number, seed: number) {
  const order = Array.from({ length }, (_, index) => index);
  let state = seed + 7;
  for (let index = length - 1; index > 0; index -= 1) {
    state = (state * 9301 + 49297) % 233280;
    const swap = Math.floor((state / 233280) * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  if (length > 1 && order.every((value, index) => value === index)) order.reverse();
  return order;
}

function Choices({ question, answer, checked, onAnswer }: {
  question: Extract<GrammarQuestion, { type: "choice" | "particle" }>; answer?: number; checked: boolean; onAnswer: (value: number) => void;
}) {
  return (
    <ol className="grid gap-2 sm:grid-cols-2">
      {question.choices.map((choice, index) => {
        const right = checked && index === question.answerIndex;
        const wrong = checked && index === answer && index !== question.answerIndex;
        return (
          <li key={index}>
            <button type="button" disabled={checked} onClick={() => onAnswer(index)}
              className={cn("flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-[15px] transition",
                right ? "border-[#9BC8A9] bg-[#E7F0E9] text-[#1F4F31] dark:border-[#2F6B45] dark:bg-[#21382A] dark:text-[#CFE9D7]"
                  : wrong ? "border-[#E3A9A9] bg-[#F8E5E5] text-[#7A2424] dark:border-[#7A3434] dark:bg-[#3A2424] dark:text-[#F5C6C6]"
                  : answer === index ? "border-slate-500 bg-[var(--app-surface-2)] text-slate-900 dark:border-neutral-300 dark:text-white"
                  : "border-[var(--app-border)] text-slate-700 hover:bg-[var(--app-surface-2)] dark:text-neutral-200")}>
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                right ? "bg-[#2F6B45] text-white" : wrong ? "bg-[#B23A3A] text-white" : "bg-slate-100 text-slate-500 dark:bg-white/10")}>
                {right ? "✓" : wrong ? "✕" : index + 1}
              </span>
              <span lang="ja" className={`${jp} min-w-0`}>{choice}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Order({ question, seed, answer, checked, onAnswer }: {
  question: Extract<GrammarQuestion, { type: "order" }>; seed: number; answer: number[]; checked: boolean; onAnswer: (value: number[]) => void;
}) {
  const order = React.useMemo(() => shuffledOrder(question.tiles.length, seed), [question.tiles.length, seed]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-lg border border-dashed border-[var(--app-border)] px-3 py-2">
        {answer.length === 0 ? <span className="text-[14px] text-slate-400">Bấm các cụm từ bên dưới theo đúng thứ tự.</span> : null}
        {answer.map((tile, position) => (
          <button key={`${tile}-${position}`} type="button" disabled={checked} onClick={() => onAnswer(answer.filter((_, index) => index !== position))}
            className={`${jp} rounded-md bg-[var(--app-surface-2)] px-3 py-1.5 text-[16px] text-slate-900 dark:text-white`}>
            {question.tiles[tile]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {order.map((tile) => (
          <button key={tile} type="button" disabled={checked || answer.includes(tile)} onClick={() => onAnswer([...answer, tile])}
            className={`${jp} rounded-md border border-[var(--app-border)] px-3 py-1.5 text-[16px] text-slate-800 transition hover:bg-[var(--app-surface-2)] disabled:opacity-30 dark:text-neutral-100`}>
            {question.tiles[tile]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** One exercise set for a grammar point: answer, check, then the next question; a score at the end. */
export function GrammarPractice({ point, accent, onClose }: { point: GrammarPoint; accent: string; onClose: () => void }) {
  const kinds = practiceKinds(point);
  const study = useGrammarStudy();
  const [kind, setKind] = React.useState<GrammarKind>(kinds[0]?.kind ?? "choice");
  const questions = React.useMemo(() => grammarExercises(point, kind), [point, kind]);
  const [index, setIndex] = React.useState(0);
  const [answer, setAnswer] = React.useState<GrammarAnswer | undefined>();
  const [checked, setChecked] = React.useState(false);
  const [grades, setGrades] = React.useState<boolean[]>([]);
  const question = questions[index];
  const done = questions.length > 0 && index >= questions.length;
  const correct = grades.filter(Boolean).length;

  const restart = (next: GrammarKind = kind) => {
    setKind(next);
    setIndex(0);
    setAnswer(undefined);
    setChecked(false);
    setGrades([]);
  };
  const check = () => {
    if (!question || answer === undefined) return;
    const next = [...grades, gradeGrammar(question, answer)];
    setGrades(next);
    setChecked(true);
    if (next.length === questions.length) {
      study.record({ id: point.id, type: "grade", total: next.length, correct: next.filter(Boolean).length });
    }
  };
  const advance = () => {
    setIndex((value) => value + 1);
    setAnswer(undefined);
    setChecked(false);
  };
  const ready = question?.type === "order" ? Array.isArray(answer) && answer.length === question.tiles.length : typeof answer === "number";

  return (
    <section aria-label={`Luyện tập ${point.title}`} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] text-slate-400">Luyện tập</p>
          <h2 lang="ja" className={`${jp} text-[26px] font-bold text-slate-950 dark:text-white`}>{point.title}</h2>
        </div>
        <button type="button" onClick={onClose} className={cn(secondary, "gap-1.5")}>
          <CloseRoundedIcon sx={{ fontSize: 18 }} />Xem lại mẫu
        </button>
      </div>

      {kinds.length > 1 ? (
        <div role="tablist" className="flex w-fit flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
          {kinds.map((item) => (
            <button key={item.kind} type="button" role="tab" aria-selected={kind === item.kind} onClick={() => restart(item.kind)}
              className={cn("rounded-lg px-3.5 py-1.5 text-[14px] font-medium transition",
                kind === item.kind ? "bg-[var(--app-surface)] text-slate-900 shadow-sm dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-neutral-400")}>
              {grammarKindInfo[item.kind].title} <span className="tabular-nums text-slate-400">{item.count}</span>
            </button>
          ))}
        </div>
      ) : null}

      {done ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6">
          <p className="text-[15px] text-slate-500 dark:text-neutral-400">{grammarKindInfo[kind].title} · hoàn thành</p>
          <p className="text-[40px] font-bold leading-none tabular-nums text-slate-950 dark:text-white">
            {correct}<span className="text-[20px] font-normal text-slate-400">/{questions.length}</span>
          </p>
          <p className="text-[15px] text-slate-600 dark:text-neutral-300">
            {correct === questions.length ? "Đúng hết, bạn đã nắm chắc mẫu này." : correct >= questions.length / 2 ? "Khá tốt. Xem lại các câu sai rồi làm lại nhé." : "Hãy đọc lại ví dụ của mẫu rồi thử lại."}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => restart()} className={primary} style={{ backgroundColor: accent }}>Làm lại</button>
            <button type="button" onClick={onClose} className={secondary}>Xem lại mẫu</button>
          </div>
        </div>
      ) : question ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5">
          <div className="flex items-center justify-between gap-3 text-[13px] text-slate-400">
            <span>Câu {index + 1} / {questions.length} · {grammarKindInfo[kind].description}</span>
            <span className="tabular-nums">Đúng {correct}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
            <div className="h-full rounded-full transition-all" style={{ width: `${(grades.length / questions.length) * 100}%`, backgroundColor: accent }} />
          </div>
          <p lang="ja" className={`${jp} whitespace-pre-line text-[18px] leading-8 text-slate-950 dark:text-white`}>{question.prompt}</p>

          {question.type === "order" ? (
            <Order key={index} question={question} seed={index + point.lesson} answer={Array.isArray(answer) ? answer : []} checked={checked} onAnswer={setAnswer} />
          ) : (
            <Choices question={question} answer={typeof answer === "number" ? answer : undefined} checked={checked} onAnswer={setAnswer} />
          )}

          {checked ? (
            <div className={cn("flex gap-3 rounded-lg px-4 py-3 text-[14px] leading-6",
              grades[index] ? "bg-[#E7F0E9] text-[#1F4F31] dark:bg-[#21382A] dark:text-[#CFE9D7]" : "bg-[#FBF5E8] text-[#6B4E16] dark:bg-[#3A2E17] dark:text-[#E9CF9A]")}>
              {grades[index] ? <CheckRoundedIcon sx={{ fontSize: 20 }} /> : <CloseRoundedIcon sx={{ fontSize: 20 }} />}
              <span>
                <span className="font-semibold">{grades[index] ? "Chính xác. " : "Chưa đúng. "}</span>
                {!grades[index] ? <>Đáp án: <span lang="ja" className={jp}>{grammarAnswerText(question)}</span>. </> : null}
                {question.explanation}
              </span>
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            {!checked && question.type === "order" && Array.isArray(answer) && answer.length ? (
              <button type="button" onClick={() => setAnswer([])} className={secondary}>Xếp lại</button>
            ) : null}
            {checked ? (
              <button type="button" onClick={advance} className={primary} style={{ backgroundColor: accent }}>
                {index + 1 < questions.length ? "Câu tiếp →" : "Xem kết quả"}
              </button>
            ) : (
              <button type="button" disabled={!ready} onClick={check} className={primary} style={{ backgroundColor: accent }}>Kiểm tra</button>
            )}
          </div>
        </div>
      ) : (
        <p className="py-10 text-center text-[15px] text-slate-500">Mẫu này chưa có câu luyện tập.</p>
      )}
    </section>
  );
}
