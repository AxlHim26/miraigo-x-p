import { useCallback, useEffect, useRef, useState } from "react";

import WebLink from "@/features/web/components/web-link";
import { courseCover } from "@/features/web/courses/course-cover";
import { useVideoLessons } from "@/features/web/listening/use-video-lessons";
import { useModelSpeech } from "@/features/web/practice/voice/use-model-speech";
import { cn } from "@/features/web/styles/cn";

import AiListeningSection from "./ai-listening-section";
import { removeAiListening, useAiListeningLessons } from "./listening-ai";
import { listeningQuestions } from "./listening-data";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const COVER = courseCover({ thumbnailUrl: null });
const OK = "#2E7D4F";
const BAD = "#B23A3A";
const WARN = "#B7791F";
const textButton =
  "rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white";

/* ------------------------------------------------------------------ */
/*  Character-level diff (reused from shadowing)                       */
/* ------------------------------------------------------------------ */
interface CharDiff {
  char: string;
  status: "match" | "miss" | "extra";
}

function diffChars(expected: string, actual: string): CharDiff[] {
  const norm = (s: string) => s.replace(/[\s、。？！?!.,]+/g, "");
  const exp = norm(expected);
  const act = norm(actual);

  const m = exp.length;
  const n = act.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i]![j] =
        exp[i - 1] === act[j - 1]
          ? dp[i - 1]![j - 1]! + 1
          : Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
    }
  }

  const stack: CharDiff[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && exp[i - 1] === act[j - 1]) {
      stack.push({ char: exp[i - 1]!, status: "match" });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i]![j - 1]! >= dp[i - 1]![j]!)) {
      stack.push({ char: act[j - 1]!, status: "extra" });
      j--;
    } else {
      stack.push({ char: exp[i - 1]!, status: "miss" });
      i--;
    }
  }

  const result: CharDiff[] = [];
  while (stack.length > 0) result.push(stack.pop()!);
  return result;
}

function computeAccuracy(expected: string, actual: string): number {
  const diffs = diffChars(expected, actual);
  const matched = diffs.filter((d) => d.status === "match").length;
  const total = diffs.filter((d) => d.status !== "extra").length;
  return total > 0 ? Math.round((matched / total) * 100) : 0;
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
type ListenMode = "dictation" | "quiz";
type AnswerState = "idle" | "correct" | "wrong";

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
export default function PracticeListeningView() {
  const { lessons: videoLessons } = useVideoLessons();
  const aiLessons = useAiListeningLessons();
  const [mode, setMode] = useState<ListenMode>("quiz");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Quiz state
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answerState, setAnswerState] = useState<AnswerState>("idle");
  const [streak, setStreak] = useState(0);

  // Dictation state
  const [userInput, setUserInput] = useState("");
  const [dictationSubmitted, setDictationSubmitted] = useState(false);
  const [dictationDiffs, setDictationDiffs] = useState<CharDiff[]>([]);
  const [dictationAccuracy, setDictationAccuracy] = useState(0);

  // Stats
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const question = listeningQuestions[currentIdx];

  // Shuffle answers for quiz mode
  const [quizChoices, setQuizChoices] = useState<string[]>([]);

  useEffect(() => {
    if (!question) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- copied from miraigo-fe
      setQuizChoices([]);
      return;
    }
    const all = [question.meaning, ...question.distractors];
    // Fisher-Yates shuffle
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j]!, all[i]!];
    }
    setQuizChoices(all);
  }, [question]);

  // ── TTS: the AI platform's VOICEVOX voice, or the browser's voice when it is unavailable ──
  const narrator = useModelSpeech(0.9);
  const handleSpeak = useCallback(
    async (rate = 0.9) => {
      if (!question) return;
      if (await narrator.speak(question.speakText, rate)) return;

      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(question.speakText);
      utterance.lang = "ja-JP";
      utterance.rate = rate - 0.05;

      const voices = synth.getVoices();
      const jaVoice = voices.find((v) => v.lang.startsWith("ja"));
      if (jaVoice) utterance.voice = jaVoice;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      synth.speak(utterance);
    },
    [narrator, question],
  );

  // ── Quiz: Select answer ──
  const handleQuizSelect = useCallback(
    (choice: string) => {
      if (answerState !== "idle" || !question) return;
      setSelectedAnswer(choice);
      setTotalAnswered((p) => p + 1);

      if (choice === question.meaning) {
        setAnswerState("correct");
        setStreak((p) => p + 1);
        setTotalCorrect((p) => p + 1);
      } else {
        setAnswerState("wrong");
        setStreak(0);
      }
    },
    [answerState, question],
  );

  // ── Dictation: Submit ──
  const handleDictationSubmit = useCallback(() => {
    if (!question || !userInput.trim()) return;
    const diffs = diffChars(question.japanese, userInput);
    const acc = computeAccuracy(question.japanese, userInput);
    setDictationDiffs(diffs);
    setDictationAccuracy(acc);
    setDictationSubmitted(true);
    setTotalAnswered((p) => p + 1);
    if (acc >= 80) {
      setTotalCorrect((p) => p + 1);
      setStreak((p) => p + 1);
    } else {
      setStreak(0);
    }
  }, [question, userInput]);

  // ── Navigation ──
  const handleNext = useCallback(() => {
    setCurrentIdx((prev) => (prev + 1) % listeningQuestions.length);
    setSelectedAnswer(null);
    setAnswerState("idle");
    setUserInput("");
    setDictationSubmitted(false);
    setDictationDiffs([]);
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentIdx((prev) => (prev - 1 + listeningQuestions.length) % listeningQuestions.length);
    setSelectedAnswer(null);
    setAnswerState("idle");
    setUserInput("");
    setDictationSubmitted(false);
    setDictationDiffs([]);
  }, []);

  const handleModeChange = useCallback((_: unknown, val: ListenMode | null) => {
    if (!val) return;
    setMode(val);
    setSelectedAnswer(null);
    setAnswerState("idle");
    setUserInput("");
    setDictationSubmitted(false);
    setDictationDiffs([]);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
      if (event.key.toLowerCase() === "r") void handleSpeak();
      else if (mode === "quiz" && answerState === "idle") {
        const choice = quizChoices[Number(event.key) - 1];
        if (choice) handleQuizSelect(choice);
      } else if (event.key === "Enter") handleNext();
      if (event.key === "ArrowRight") handleNext();
      else if (event.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!question) return null;

  const accuracyColor = dictationAccuracy >= 80 ? OK : dictationAccuracy >= 50 ? WARN : BAD;
  const answered = mode === "quiz" ? answerState !== "idle" : dictationSubmitted;

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1200px] flex-col pb-14">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Luyện nghe</h1>
        <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Xem video hội thoại, nghe bài do AI tạo, hoặc luyện nhanh từng câu ngắn.</p>
      </header>

      {/* Video lessons */}
      <section aria-labelledby="video-heading" className="mt-8">
        <h2 id="video-heading" className="border-l-[3px] border-[var(--brand)] pl-3 text-[19px] font-bold text-slate-950 dark:text-white">
          Bài nghe
        </h2>
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {videoLessons.map((lesson) => (
            <li key={lesson.id}>
              <WebLink
                href={`/practice/listening/video/${lesson.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[0_6px_20px_-12px_rgba(60,30,30,0.25)] transition duration-300 hover:-translate-y-1.5 hover:border-[var(--brand-border)] hover:shadow-[0_22px_40px_-18px_rgba(140,50,55,0.4)]"
              >
                <span className="relative block aspect-[16/8] overflow-hidden">
                  <img src={COVER} alt="" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]" />
                  <span className="absolute left-4 top-4 rounded-lg bg-[var(--brand)] px-2.5 py-0.5 text-[15px] font-bold text-white">{lesson.level}</span>
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/85 text-[var(--brand-deep)] shadow-sm transition duration-300 group-hover:scale-110 group-hover:bg-[var(--brand)] group-hover:text-white">
                      <svg aria-hidden viewBox="0 0 20 20" className="ml-0.5 h-5 w-5" fill="currentColor">
                        <path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" />
                      </svg>
                    </span>
                  </span>
                </span>
                <span className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  <span className="text-[13px] font-medium text-[var(--brand-deep)]">{lesson.title}</span>
                  <span className="mt-0.5 text-[18px] font-bold text-slate-950 transition-colors group-hover:text-[var(--brand-deep)] dark:text-white">{lesson.topic}</span>
                  <span className="mt-3 text-[14px] text-slate-500 dark:text-neutral-400">
                    {lesson.lines.length} câu thoại · {lesson.questions.length} câu hỏi
                  </span>
                </span>
              </WebLink>
            </li>
          ))}
          {aiLessons.map((lesson) => (
            <li key={lesson.id} className="relative">
              <WebLink
                href={`/practice/listening/ai?id=${encodeURIComponent(lesson.id)}`}
                className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[0_6px_20px_-12px_rgba(60,30,30,0.25)] transition duration-300 hover:-translate-y-1.5 hover:border-[var(--brand-border)] hover:shadow-[0_22px_40px_-18px_rgba(140,50,55,0.4)]"
              >
                <span className="relative block aspect-[16/8] overflow-hidden bg-gradient-to-br from-[var(--brand-from)] to-[#4a2428]">
                  <span aria-hidden lang="ja" className={`${jp} absolute -right-3 -top-8 select-none text-[150px] font-bold leading-none text-white/10 transition duration-700 group-hover:scale-[1.06]`}>
                    聴
                  </span>
                  <span className="absolute left-4 top-4 flex gap-1.5">
                    <span className="rounded-lg bg-white px-2.5 py-0.5 text-[15px] font-bold text-[var(--brand-deep)]">{lesson.level}</span>
                    <span className="rounded-lg bg-white/20 px-2.5 py-0.5 text-[13px] font-bold leading-[22px] text-white">AI</span>
                  </span>
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/85 text-[var(--brand-deep)] shadow-sm transition duration-300 group-hover:scale-110 group-hover:bg-white">
                      <svg aria-hidden viewBox="0 0 20 20" className="ml-0.5 h-5 w-5" fill="currentColor">
                        <path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" />
                      </svg>
                    </span>
                  </span>
                </span>
                <span className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  <span className="text-[13px] font-medium text-[var(--brand-deep)]">Bài nghe AI</span>
                  <span lang="ja" className={`${jp} mt-0.5 line-clamp-1 text-[18px] font-bold text-slate-950 transition-colors group-hover:text-[var(--brand-deep)] dark:text-white`}>
                    {lesson.title}
                  </span>
                  <span className="mt-3 text-[14px] text-slate-500 dark:text-neutral-400">
                    {lesson.lines.length} câu thoại · {lesson.questions.length} câu hỏi
                  </span>
                </span>
              </WebLink>
              <button
                type="button"
                aria-label={`Xoá bài nghe AI ${lesson.title}`}
                onClick={() => removeAiListening(lesson.id)}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white transition hover:bg-black/45"
              >
                <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="m5 5 10 10M15 5 5 15" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <AiListeningSection />

      {/* Short sentences */}
      <section aria-labelledby="quick-heading" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="quick-heading" className="border-l-[3px] border-[var(--brand)] pl-3 text-[19px] font-bold text-slate-950 dark:text-white">
            Luyện câu ngắn
          </h2>
          <div className="flex rounded-xl bg-[var(--app-surface-2)] p-1 text-[14px]" role="group" aria-label="Chế độ">
            {(
              [
                { id: "quiz", label: "Chọn nghĩa" },
                { id: "dictation", label: "Chép chính tả" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={mode === item.id}
                onClick={() => handleModeChange(null, item.id)}
                className={cn(
                  "rounded-lg px-4 py-1.5 font-semibold transition",
                  mode === item.id ? "bg-[var(--app-surface)] text-[var(--brand-deep)] shadow-sm" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid overflow-hidden rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] md:grid-cols-[300px_minmax(0,1fr)]">
          {/* Player side */}
          <div className="flex flex-col items-center justify-center gap-5 bg-[color-mix(in_srgb,var(--brand-soft)_70%,transparent)] px-6 py-10">
            <span className="rounded-full bg-[var(--app-surface)] px-3 py-1 text-[13px] font-semibold text-[var(--brand-deep)]">
              {question.level} · Câu {currentIdx + 1} / {listeningQuestions.length}
            </span>
            <button
              type="button"
              onClick={() => void handleSpeak()}
              aria-label="Nghe câu"
              className={cn(
                "relative flex h-24 w-24 items-center justify-center rounded-full bg-[var(--brand)] text-white shadow-[0_12px_28px_-12px_rgba(140,50,55,0.7)] transition hover:scale-105 hover:bg-[var(--brand-deep)]",
                (isSpeaking || narrator.state === "playing") && "ring-8 ring-[var(--brand)]/20",
              )}
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor" />
                <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
              </svg>
            </button>
            <p className="text-[13px] text-slate-500 dark:text-neutral-400">
              {narrator.state === "loading" ? "Đang tạo giọng…" : isSpeaking || narrator.state === "playing" ? "Đang phát…" : "Bấm để nghe · phím R"}
            </p>
            <button
              type="button"
              onClick={() => void handleSpeak(0.6)}
              className="-mt-2 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--brand-deep)] hover:underline"
            >
              Nghe chậm
            </button>
            {narrator.credit ? <p className="-mt-3 text-[11px] text-slate-400">Giọng đọc: {narrator.credit}</p> : null}
            <div className="flex w-full gap-2 text-center">
              <span className="flex-1 rounded-xl bg-[var(--app-surface)] py-2">
                <span className="block text-[18px] font-bold tabular-nums text-slate-950 dark:text-white">
                  {totalCorrect}/{totalAnswered}
                </span>
                <span className="text-[12px] text-slate-500">Đúng</span>
              </span>
              <span className="flex-1 rounded-xl bg-[var(--app-surface)] py-2">
                <span className="block text-[18px] font-bold tabular-nums text-slate-950 dark:text-white">{streak}</span>
                <span className="text-[12px] text-slate-500">Chuỗi</span>
              </span>
            </div>
          </div>

          {/* Answer side */}
          <div className="flex min-w-0 flex-col p-6">
            <div className="h-1.5 rounded-full bg-[var(--app-surface-2)]">
              <div className="h-1.5 rounded-full bg-[var(--brand)] transition-[width] duration-300" style={{ width: `${((currentIdx + 1) / listeningQuestions.length) * 100}%` }} />
            </div>
            <p className="mt-5 text-[15px] font-semibold text-slate-700 dark:text-neutral-200">
              {mode === "quiz" ? "Câu bạn vừa nghe có nghĩa là gì?" : "Gõ lại câu tiếng Nhật bạn nghe được"}
            </p>

            {mode === "quiz" ? (
              <div role="radiogroup" aria-label="Các đáp án" className="mt-4 grid gap-3 sm:grid-cols-2">
                {quizChoices.map((choice, idx) => {
                  const isSelected = selectedAnswer === choice;
                  const isCorrect = choice === question.meaning;
                  const tone = answered ? (isCorrect ? OK : isSelected ? BAD : null) : null;
                  return (
                    <button
                      key={choice}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={answered}
                      onClick={() => handleQuizSelect(choice)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[16px] transition",
                        tone ? "font-semibold" : "border-[var(--app-border)] text-slate-900 dark:text-neutral-100",
                        !answered && "hover:border-[var(--brand-border)] hover:bg-[var(--app-surface-2)]",
                        answered && !tone && "opacity-50",
                      )}
                      style={tone ? { color: tone, borderColor: `${tone}66`, background: `${tone}10` } : undefined}
                    >
                      <span
                        className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold tabular-nums", tone ? "" : "bg-[var(--brand-soft)] text-[var(--brand-deep)]")}
                        style={tone ? { background: tone, color: "white" } : undefined}
                      >
                        {idx + 1}
                      </span>
                      <span className="flex-1">{choice}</span>
                    </button>
                  );
                })}
              </div>
            ) : !dictationSubmitted ? (
              <textarea
                ref={inputRef}
                value={userInput}
                onChange={(event) => setUserInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    handleDictationSubmit();
                  }
                }}
                rows={3}
                lang="ja"
                placeholder="Gõ câu tiếng Nhật…"
                className={`${jp} mt-4 w-full resize-none rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 text-[18px] text-slate-950 outline-none placeholder:text-[15px] placeholder:text-slate-400 focus:border-[var(--brand-border)] dark:text-white`}
              />
            ) : (
              <div className="mt-4 rounded-xl bg-[var(--app-surface-2)] px-4 py-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] font-semibold text-slate-500">Bạn đã gõ</span>
                  <span className="text-[14px] font-semibold tabular-nums" style={{ color: accuracyColor }}>
                    Chính xác {dictationAccuracy}%
                  </span>
                </div>
                <p lang="ja" className={`${jp} mt-1 text-[22px] leading-[1.9] tracking-wide`}>
                  {dictationDiffs.map((d, idx) => (
                    <span
                      key={idx}
                      style={{
                        color: d.status === "match" ? undefined : d.status === "miss" ? BAD : WARN,
                        textDecoration: d.status === "miss" ? "line-through" : d.status === "extra" ? "underline" : "none",
                      }}
                      className={d.status === "match" ? "text-slate-950 dark:text-white" : "font-semibold"}
                    >
                      {d.char}
                    </span>
                  ))}
                </p>
                <p className="text-[12px] text-slate-400">
                  <span style={{ color: BAD }}>Gạch ngang</span> là chữ thiếu · <span style={{ color: WARN }}>gạch dưới</span> là chữ thừa
                </p>
              </div>
            )}

            {answered ? (
              <div className="mt-4 rounded-xl border-l-[3px] border-[var(--brand)] bg-[var(--app-surface-2)] px-4 py-3">
                <p lang="ja" className={`${jp} text-[18px] text-slate-950 dark:text-white`}>
                  {question.japanese}
                </p>
                <p className="mt-0.5 text-[14px] text-slate-600 dark:text-neutral-400">{question.meaning}</p>
              </div>
            ) : null}

            <div className="mt-auto flex items-center gap-2 pt-6">
              <button type="button" onClick={handlePrev} className={textButton}>
                ← Câu trước
              </button>
              <span className="ml-auto hidden text-[12px] text-slate-400 lg:inline">1–4 chọn · R nghe lại · ← → đổi câu</span>
              {mode === "dictation" && !dictationSubmitted ? (
                <button
                  type="button"
                  onClick={handleDictationSubmit}
                  disabled={!userInput.trim()}
                  className="h-11 min-w-[120px] rounded-xl bg-[var(--brand)] px-5 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-30"
                >
                  Kiểm tra
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className={cn(
                    "h-11 min-w-[120px] rounded-xl px-5 text-[14px] font-semibold transition",
                    answered ? "bg-[var(--brand)] text-white hover:bg-[var(--brand-deep)]" : "border border-[var(--app-border)] text-slate-600 hover:border-[var(--brand-border)] dark:text-neutral-300",
                  )}
                >
                  {answered ? "Câu tiếp →" : "Bỏ qua →"}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
