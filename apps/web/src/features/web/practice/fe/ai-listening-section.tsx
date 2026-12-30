import { useRouter, type Href } from "expo-router";
import { useState } from "react";

import { cn } from "@/features/web/styles/cn";

import {
  generateListeningExercise,
  listeningLengths,
  listeningQuestionCounts,
  listeningTopics,
  saveAiListening,
  type ListeningLength,
  type ListeningTopic,
} from "./listening-ai";
import { readingLevelValues } from "./reading";

const BAD = "#B23A3A";
type Level = (typeof readingLevelValues)[number];

const pillClass = (active: boolean) =>
  cn(
    "rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition",
    active
      ? "border-[var(--brand)] bg-[var(--brand)] text-white"
      : "border-[var(--app-border)] text-slate-600 hover:border-[var(--brand-border)] hover:text-[var(--brand-deep)] dark:text-neutral-300",
  );

/** AI writes a short dialogue with questions; the lesson opens on its own page, read aloud like a listening track. */
export default function AiListeningSection() {
  const router = useRouter();
  const [level, setLevel] = useState<Level>("N5");
  const [topic, setTopic] = useState<ListeningTopic>("daily");
  const [length, setLength] = useState<ListeningLength>("medium");
  const [count, setCount] = useState<number>(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const exercise = await generateListeningExercise({ level, topic, length, questionCount: count });
      saveAiListening(exercise);
      router.push(`/practice/listening/ai?id=${encodeURIComponent(exercise.id)}` as Href);
    } catch {
      setError("Chưa tạo được bài nghe. Kiểm tra kết nối hoặc cấu hình AI rồi thử lại.");
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="ai-listening-heading" className="mt-12">
      <h2 id="ai-listening-heading" className="border-l-[3px] border-[var(--brand)] pl-3 text-[19px] font-bold text-slate-950 dark:text-white">
        Bài nghe do AI tạo
      </h2>
      <p className="mt-1 pl-[15px] text-[14px] text-slate-500 dark:text-neutral-400">
        AI viết một đoạn hội thoại mới, đọc to cho bạn nghe, rồi hỏi bạn vài câu trắc nghiệm.
      </p>

      <div className="mt-4 rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] p-6">
        <div className="grid gap-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:items-center">
          <span className="text-[13px] font-semibold text-slate-500">Cấp độ</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Cấp độ">
            {readingLevelValues.map((value) => (
              <button key={value} type="button" aria-pressed={level === value} onClick={() => setLevel(value)} className={pillClass(level === value)}>
                {value}
              </button>
            ))}
          </div>
          <span className="text-[13px] font-semibold text-slate-500">Chủ đề</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chủ đề">
            {listeningTopics.map((item) => (
              <button key={item.id} type="button" aria-pressed={topic === item.id} onClick={() => setTopic(item.id)} className={pillClass(topic === item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-[13px] font-semibold text-slate-500">Độ dài</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Độ dài">
            {listeningLengths.map((item) => (
              <button key={item.id} type="button" aria-pressed={length === item.id} onClick={() => setLength(item.id)} title={item.hint} className={pillClass(length === item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-[13px] font-semibold text-slate-500">Số câu hỏi</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Số câu hỏi">
            {listeningQuestionCounts.map((value) => (
              <button key={value} type="button" aria-pressed={count === value} onClick={() => setCount(value)} className={cn(pillClass(count === value), "min-w-[44px] tabular-nums")}>
                {value}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--app-border)] pt-5">
          <p className="text-[13px] text-slate-500 dark:text-neutral-400">
            Hội thoại {level} · {listeningLengths.find((item) => item.id === length)?.hint} · {count} câu hỏi trắc nghiệm.
          </p>
          <button
            type="button"
            onClick={() => void generate()}
            disabled={loading}
            className="ml-auto inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[var(--brand-from)] to-[var(--brand-to)] px-6 text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_var(--brand-glow)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-12px_var(--brand-glow)] disabled:translate-y-0 disabled:opacity-60"
          >
            {loading ? (
              <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                <path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9L12 2.5Zm6.5 11l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6Z" />
              </svg>
            )}
            {loading ? "AI đang soạn bài…" : "Tạo bài nghe"}
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-[14px]" style={{ color: BAD }}>
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
