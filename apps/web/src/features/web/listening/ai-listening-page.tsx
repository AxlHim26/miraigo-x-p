import * as React from "react";

import { Ruby } from "@/features/web/components/ruby-text";
import WebLink from "@/features/web/components/web-link";
import type { VideoLesson } from "@/features/web/listening/listening-video-mock";
import { LessonView, btnSolid, type PlayerProps } from "@/features/web/listening/listening-video-page";
import { loadAiListening, type AiListeningExercise } from "@/features/web/practice/fe/listening-ai";
import { pickPreferredJapaneseFemaleVoice } from "@/features/web/practice/fe/voice-picker";
import { cn } from "@/features/web/styles/cn";

const SPEEDS = [0.9, 0.7, 1.1];

/** The AI exercise in the shape the lesson page reads: a line starts at its own index. */
function toLesson(exercise: AiListeningExercise): VideoLesson {
  return {
    id: exercise.id,
    title: exercise.title,
    level: exercise.level,
    topic: exercise.title,
    videoUrl: "",
    lines: exercise.lines.map((line, index) => ({ at: index, speaker: line.speaker === "A" ? "男" : "女", text: line.text, meaning: line.translationVi })),
    words: [],
    questions: exercise.questions.map((question) => ({
      prompt: question.question,
      options: question.options.map((option) => option.text),
      answer: question.options.findIndex((option) => option.id === question.correctOptionId),
      explanation: question.explanationVi,
    })),
  };
}

/** A second Japanese voice for the man when the browser has one, so the two speakers sound different. */
function voicesFor(synth: SpeechSynthesis) {
  const japanese = synth.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ja"));
  const female = pickPreferredJapaneseFemaleVoice(japanese) ?? japanese[0] ?? null;
  const male = japanese.find((voice) => voice !== female && /otoya|ichiro|keita|male|男性/i.test(voice.name)) ?? japanese.find((voice) => voice !== female) ?? female;
  return { 男: male, 女: female } as Record<string, SpeechSynthesisVoice | null>;
}

/** Reads the dialogue aloud with the browser's Japanese voices, line by line, in place of a video. */
function SpeechPlayer({ lesson, time, onTime, seekRef }: PlayerProps) {
  const run = React.useRef(0);
  const [playing, setPlaying] = React.useState(false);
  const [plays, setPlays] = React.useState(0);
  const [speed, setSpeed] = React.useState(SPEEDS[0]!);
  const [captions, setCaptions] = React.useState(true);
  const [unsupported, setUnsupported] = React.useState(false);
  const total = lesson.lines.length;
  const line = time >= 0 ? lesson.lines[Math.round(time)] : undefined;

  const stop = React.useCallback(() => {
    run.current += 1;
    window.speechSynthesis?.cancel();
    setPlaying(false);
  }, []);

  const play = React.useCallback(
    (from = 0, rate = speed) => {
      const synth = window.speechSynthesis;
      if (!synth) {
        setUnsupported(true);
        return;
      }
      stop();
      const id = run.current;
      const voices = voicesFor(synth);
      setPlaying(true);
      if (from === 0) setPlays((count) => count + 1);
      lesson.lines.slice(from).forEach((item, offset) => {
        const index = from + offset;
        const utterance = new SpeechSynthesisUtterance(item.text);
        utterance.lang = "ja-JP";
        utterance.rate = rate;
        const voice = voices[item.speaker];
        if (voice) utterance.voice = voice;
        // With a single Japanese voice, a lower pitch still tells the man apart.
        utterance.pitch = item.speaker === "男" && voices.男 === voices.女 ? 0.75 : 1;
        utterance.onstart = () => {
          if (run.current === id) onTime(index);
        };
        utterance.onend = () => {
          if (run.current === id && index === total - 1) setPlaying(false);
        };
        synth.speak(utterance);
      });
    },
    [lesson.lines, onTime, speed, stop, total],
  );

  React.useEffect(() => {
    seekRef.current = (at) => play(at);
  }, [play, seekRef]);

  // The learner just pressed "Tạo bài nghe", so the dialogue starts on its own.
  const started = React.useRef(false);
  React.useEffect(() => {
    if (started.current) return undefined;
    // Chrome loads its voices after the page; wait a moment for them, but not for long.
    const synth = window.speechSynthesis;
    const begin = () => {
      if (started.current) return;
      started.current = true;
      play(0);
    };
    const waitForVoices = synth && !synth.getVoices().length;
    if (waitForVoices) synth.addEventListener("voiceschanged", begin, { once: true });
    const timer = window.setTimeout(begin, waitForVoices ? 600 : 0);
    return () => {
      synth?.removeEventListener("voiceschanged", begin);
      window.clearTimeout(timer);
    };
  }, [play]);
  React.useEffect(() => stop, [stop]);

  const control = "flex h-9 items-center justify-center rounded-lg px-2 text-white/90 transition hover:bg-white/15 hover:text-white";
  return (
    <div className="relative flex aspect-video flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--brand-from)] to-[#4a2428] text-white">
      <span aria-hidden lang="ja" className="pointer-events-none absolute -right-6 -top-10 select-none font-['Noto_Sans_JP',sans-serif] text-[220px] font-bold leading-none text-white/[0.07]">
        聴
      </span>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold">
          {lesson.level} · Bài nghe AI · {total} lượt lời
        </span>
        <button
          type="button"
          onClick={() => (playing ? stop() : play(0))}
          aria-label={playing ? "Dừng đọc" : "Nghe bài"}
          className={cn("flex h-20 w-20 items-center justify-center rounded-full bg-white text-[var(--brand-deep)] shadow-lg transition hover:scale-105", playing && "ring-8 ring-white/20")}
        >
          {playing ? (
            <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg aria-hidden viewBox="0 0 20 20" className="ml-1 h-8 w-8" fill="currentColor">
              <path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" />
            </svg>
          )}
        </button>
        {unsupported ? (
          <p className="text-[13px] text-white/85">Trình duyệt này không đọc được tiếng Nhật. Hãy dùng Chrome, Edge hoặc Safari.</p>
        ) : captions && line ? (
          <Ruby text={line.text} className="rounded-lg bg-black/35 px-3 py-1 text-[18px] leading-[2] [&_rt]:text-white/70" />
        ) : (
          <p className="text-[13px] text-white/80">{plays ? "Bấm để nghe lại từ đầu, hoặc bấm một câu thoại bên dưới." : "Bấm để nghe"}</p>
        )}
      </div>
      <div className="flex items-center gap-2 bg-black/25 px-3 py-2">
        <span className="text-[13px] tabular-nums text-white/90">
          {playing && line ? `Lượt ${Math.round(time) + 1} / ${total}` : `Đã nghe ${plays} lần`}
        </span>
        <div className="ml-auto flex items-center gap-1">
          {lesson.lines.map((item, index) => (
            <span key={item.at} className={cn("h-1.5 w-4 rounded-full transition", index <= time && playing ? "bg-white" : "bg-white/30")} />
          ))}
        </div>
        <button type="button" aria-pressed={captions} aria-label="Phụ đề" onClick={() => setCaptions((value) => !value)} className={cn(control, "ml-2 text-[12px] font-bold")}>
          <span className={cn("rounded border px-1 leading-4", captions ? "border-white bg-white text-black" : "border-white/80")}>CC</span>
        </button>
        <button
          type="button"
          aria-label="Tốc độ đọc"
          onClick={() => {
            const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;
            setSpeed(next);
            if (playing) play(Math.max(0, Math.round(time)), next);
          }}
          className={cn(control, "w-12 text-[13px] font-semibold tabular-nums")}
        >
          {speed.toFixed(1)}×
        </button>
      </div>
    </div>
  );
}

export default function AiListeningPage() {
  const [exercise] = React.useState(loadAiListening);
  if (!exercise) {
    return (
      <p className="mg-reset py-10 text-[15px] text-slate-600">
        Chưa có bài nghe AI nào.{" "}
        <WebLink href="/practice/listening" className="font-semibold text-[var(--brand-deep)] underline">
          Về Luyện nghe để tạo bài
        </WebLink>
      </p>
    );
  }
  const lesson = toLesson(exercise);
  return (
    <LessonView
      key={lesson.id}
      lesson={lesson}
      heading="Luyện nghe (AI)"
      subtitle={`${lesson.level} · ${lesson.title} · Nghe hội thoại và trả lời các câu hỏi.`}
      crumb="Bài nghe AI"
      initialTime={-1}
      renderPlayer={(props) => <SpeechPlayer {...props} />}
      nextAction={
        <WebLink href="/practice/listening" className={btnSolid}>
          Tạo bài khác →
        </WebLink>
      }
    />
  );
}
