import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/features/web/styles/cn";

import { generateListeningExercise, listeningTopics, type AiListeningExercise, type ListeningTopic } from "./listening-ai";
import { readingLevelValues } from "./reading";
import { pickPreferredJapaneseFemaleVoice } from "./voice-picker";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const OK = "#2E7D4F";
const BAD = "#B23A3A";
type Level = (typeof readingLevelValues)[number];

const pillClass = (active: boolean) =>
  cn(
    "rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition",
    active
      ? "border-[var(--brand)] bg-[var(--brand)] text-white"
      : "border-[var(--app-border)] text-slate-600 hover:border-[var(--brand-border)] hover:text-[var(--brand-deep)] dark:text-neutral-300",
  );

/** Picks a second Japanese voice for speaker A when the browser has one, so the two speakers sound different. */
function voicesFor(synth: SpeechSynthesis) {
  const japanese = synth.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ja"));
  const female = pickPreferredJapaneseFemaleVoice(japanese) ?? japanese[0] ?? null;
  const male = japanese.find((voice) => voice !== female && /otoya|ichiro|keita|male|男性/i.test(voice.name))
    ?? japanese.find((voice) => voice !== female)
    ?? female;
  return { A: male, B: female };
}

/** AI writes a short dialogue, the browser reads it aloud line by line, then the learner answers its questions. */
export default function AiListeningSection() {
  const [level, setLevel] = useState<Level>("N5");
  const [topic, setTopic] = useState<ListeningTopic>("daily");
  const [exercise, setExercise] = useState<AiListeningExercise | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rate, setRate] = useState(0.9);
  const [playingLine, setPlayingLine] = useState<number | null>(null);
  const [plays, setPlays] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    window.speechSynthesis?.cancel();
    setPlayingLine(null);
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback(
    (target: AiListeningExercise, speed: number) => {
      const synth = window.speechSynthesis;
      if (!synth) {
        setError("Trình duyệt này không hỗ trợ đọc tiếng Nhật. Hãy dùng Chrome, Edge hoặc Safari.");
        return;
      }
      stop();
      const id = run.current;
      const voices = voicesFor(synth);
      setPlays((count) => count + 1);
      target.lines.forEach((line, index) => {
        const utterance = new SpeechSynthesisUtterance(line.text);
        utterance.lang = "ja-JP";
        utterance.rate = speed;
        const voice = voices[line.speaker];
        if (voice) utterance.voice = voice;
        // With a single Japanese voice, a lower pitch still tells the two speakers apart.
        utterance.pitch = line.speaker === "A" && voices.A === voices.B ? 0.75 : 1;
        utterance.onstart = () => {
          if (run.current === id) setPlayingLine(index);
        };
        utterance.onend = () => {
          if (run.current === id && index === target.lines.length - 1) setPlayingLine(null);
        };
        synth.speak(utterance);
      });
    },
    [stop],
  );

  const generate = async () => {
    stop();
    setLoading(true);
    setError(null);
    try {
      const next = await generateListeningExercise({ level, topic, questionCount: 3 });
      setExercise(next);
      setAnswers({});
      setSubmitted(false);
      setShowScript(false);
      setPlays(0);
      play(next, rate);
    } catch {
      setError("Chưa tạo được bài nghe. Kiểm tra kết nối hoặc cấu hình AI rồi thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const score = exercise ? exercise.questions.filter((question) => answers[question.id] === question.correctOptionId).length : 0;
  const allAnswered = exercise ? exercise.questions.every((question) => answers[question.id]) : false;
  const speaking = playingLine !== null;

  return (
    <section aria-labelledby="ai-listening-heading" className="mt-12">
      <h2 id="ai-listening-heading" className="border-l-[3px] border-[var(--brand)] pl-3 text-[19px] font-bold text-slate-950 dark:text-white">
        Bài nghe do AI tạo
      </h2>
      <p className="mt-1 pl-[15px] text-[14px] text-slate-500 dark:text-neutral-400">
        AI viết một đoạn hội thoại mới, đọc to cho bạn nghe, rồi hỏi bạn vài câu trắc nghiệm.
      </p>

      <div className="mt-4 rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] p-6">
        <div className="grid gap-3 sm:grid-cols-[72px_minmax(0,1fr)] sm:items-center">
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
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--app-border)] pt-5">
          <p className="text-[13px] text-slate-500 dark:text-neutral-400">
            Mỗi bài gồm một đoạn hội thoại {level} và 3 câu hỏi trắc nghiệm.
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
            {loading ? "AI đang soạn bài…" : exercise ? "Tạo bài khác" : "Tạo bài nghe"}
          </button>
        </div>

        {error ? <p role="alert" className="mt-4 text-[14px]" style={{ color: BAD }}>{error}</p> : null}

        {exercise ? (
          <div className="mt-6 grid gap-6 md:grid-cols-[280px_minmax(0,1fr)]">
            {/* Player */}
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-[color-mix(in_srgb,var(--brand-soft)_70%,transparent)] px-5 py-8 text-center">
              <span className="rounded-full bg-[var(--app-surface)] px-3 py-1 text-[13px] font-semibold text-[var(--brand-deep)]">
                {exercise.level} · {exercise.lines.length} lượt lời
              </span>
              <p lang="ja" className={`${jp} text-[17px] font-bold text-slate-950 dark:text-white`}>{exercise.title}</p>
              <button
                type="button"
                onClick={() => (speaking ? stop() : play(exercise, rate))}
                aria-label={speaking ? "Dừng đọc" : "Nghe bài"}
                className={cn(
                  "flex h-20 w-20 items-center justify-center rounded-full bg-[var(--brand)] text-white shadow-[0_12px_28px_-12px_rgba(140,50,55,0.7)] transition hover:scale-105 hover:bg-[var(--brand-deep)]",
                  speaking && "ring-8 ring-[var(--brand)]/20",
                )}
              >
                {speaking ? (
                  <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                ) : (
                  <svg aria-hidden viewBox="0 0 20 20" className="ml-1 h-8 w-8" fill="currentColor"><path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" /></svg>
                )}
              </button>
              <p className="text-[13px] text-slate-500 dark:text-neutral-400">
                {speaking ? `Đang đọc lượt ${playingLine + 1} / ${exercise.lines.length}` : plays ? `Đã nghe ${plays} lần · bấm để nghe lại` : "Bấm để nghe"}
              </p>
              <div className="flex rounded-xl bg-[var(--app-surface)] p-1 text-[13px]" role="group" aria-label="Tốc độ đọc">
                {[
                  { value: 0.9, label: "Bình thường" },
                  { value: 0.7, label: "Chậm" },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={rate === item.value}
                    onClick={() => setRate(item.value)}
                    className={cn(
                      "rounded-lg px-3 py-1 font-semibold transition",
                      rate === item.value ? "bg-[var(--brand-soft)] text-[var(--brand-deep)]" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setShowScript((value) => !value)} className="text-[13px] font-medium text-[var(--brand-deep)] hover:underline">
                {showScript ? "Ẩn lời thoại" : "Xem lời thoại"}
              </button>
            </div>

            {/* Questions */}
            <div className="min-w-0">
              <ol className="flex flex-col gap-5">
                {exercise.questions.map((question, index) => (
                  <li key={question.id}>
                    <p lang="ja" className={`${jp} text-[16px] font-semibold text-slate-900 dark:text-neutral-100`}>
                      {index + 1}. {question.question}
                    </p>
                    <div role="radiogroup" aria-label={`Câu ${index + 1}`} className="mt-2 grid gap-2 sm:grid-cols-2">
                      {question.options.map((option) => {
                        const selected = answers[question.id] === option.id;
                        const correct = option.id === question.correctOptionId;
                        const tone = submitted ? (correct ? OK : selected ? BAD : null) : null;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={submitted}
                            onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: option.id }))}
                            className={cn(
                              `${jp} flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-[15px] transition`,
                              !tone && (selected ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-deep)]" : "border-[var(--app-border)] text-slate-900 dark:text-neutral-100"),
                              !submitted && !selected && "hover:border-[var(--brand-border)] hover:bg-[var(--app-surface-2)]",
                              submitted && !tone && "opacity-50",
                            )}
                            style={tone ? { color: tone, borderColor: `${tone}66`, background: `${tone}10` } : undefined}
                          >
                            <span className="font-sans text-[13px] font-bold">{option.id}</span>
                            <span className="flex-1">{option.text}</span>
                          </button>
                        );
                      })}
                    </div>
                    {submitted ? (
                      <p className="mt-2 rounded-xl bg-[var(--app-surface-2)] px-4 py-2 text-[14px] text-slate-600 dark:text-neutral-300">{question.explanationVi}</p>
                    ) : null}
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex items-center gap-3">
                {submitted ? (
                  <p className="text-[15px] font-semibold text-slate-900 dark:text-white">
                    Bạn đúng {score}/{exercise.questions.length} câu
                  </p>
                ) : (
                  <p className="text-[13px] text-slate-500">Trả lời hết các câu rồi nộp bài để xem đáp án.</p>
                )}
                {!submitted ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(true);
                      setShowScript(true);
                    }}
                    disabled={!allAnswered}
                    className="ml-auto h-11 min-w-[120px] rounded-xl bg-[var(--brand)] px-5 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-30"
                  >
                    Nộp bài
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {exercise && showScript ? (
          <ol className="mt-6 flex flex-col gap-2 border-t border-[var(--app-border)] pt-5">
            {exercise.lines.map((line, index) => (
              <li
                key={index}
                className={cn(
                  "flex gap-3 rounded-xl px-3 py-2 transition",
                  playingLine === index && "bg-[var(--brand-soft)]",
                )}
              >
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--app-surface-2)] text-[12px] font-bold text-[var(--brand-deep)]">
                  {line.speaker === "A" ? "男" : "女"}
                </span>
                <span className="min-w-0">
                  <span lang="ja" className={`${jp} block text-[16px] text-slate-950 dark:text-white`}>{line.text}</span>
                  <span className="block text-[13px] text-slate-500 dark:text-neutral-400">{line.translationVi}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </section>
  );
}
