import { useLocalSearchParams } from "expo-router";
import * as React from "react";

import { Ruby } from "@/features/web/components/ruby-text";
import WebLink from "@/features/web/components/web-link";
import type { VideoLesson } from "@/features/web/listening/listening-video-mock";
import { useVideoLessons } from "@/features/web/listening/use-video-lessons";
import { Crumbs, IconTile, jp } from "@/features/web/practice/jlpt-web-ui";
import { cn } from "@/features/web/styles/cn";

const OK = "#2E7D4F";
const BAD = "#B23A3A";
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const SPEEDS = [1, 1.25, 0.75];

const btnGhost =
  "inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-5 text-[14px] font-semibold text-slate-700 transition hover:border-[var(--brand-border)] disabled:opacity-40 dark:text-neutral-200";
export const btnSolid =
  "inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-6 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-40";
const card = "rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]";

function Tabs<T extends string>({ value, items, onChange }: { value: T; items: { id: T; label: string }[]; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex gap-2">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          onClick={() => onChange(item.id)}
          className={cn(
            "rounded-xl px-4 py-2 text-[14px] font-semibold transition",
            value === item.id ? "bg-[var(--brand-soft)] text-[var(--brand-deep)]" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── video ───────────────────────── */

export type PlayerProps = { lesson: VideoLesson; time: number; onTime: (t: number) => void; seekRef: React.RefObject<((at: number) => void) | null> };

function Player({ lesson, time, onTime, seekRef }: PlayerProps) {
  const box = React.useRef<HTMLDivElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    seekRef.current = (at) => {
      const v = videoRef.current;
      if (!v) return;
      v.currentTime = at;
      void v.play();
    };
  }, [seekRef]);
  const [playing, setPlaying] = React.useState(false);
  const [duration, setDuration] = React.useState(0);
  const [muted, setMuted] = React.useState(false);
  const [captions, setCaptions] = React.useState(true);
  const [speed, setSpeed] = React.useState(1);
  const line = [...lesson.lines].reverse().find((item) => item.at <= time);
  const video = () => videoRef.current;
  const toggle = () => {
    const v = video();
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };
  const control = "flex h-9 items-center justify-center rounded-lg px-2 text-white/90 transition hover:bg-white/15 hover:text-white";
  return (
    <div ref={box} className="group relative overflow-hidden rounded-2xl bg-black">
      <video
        ref={videoRef}
        src={lesson.videoUrl}
        preload="metadata"
        playsInline
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => onTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
        className="aspect-video w-full cursor-pointer object-cover"
      />
      {captions && line ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-16 flex justify-center px-6">
          <Ruby text={line.text} className="rounded-lg bg-black/60 px-3 py-1 text-center text-[18px] leading-[2] text-white [&_rt]:text-white/70" />
        </div>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-8">
        <button type="button" onClick={toggle} aria-label={playing ? "Tạm dừng" : "Phát"} className={control}>
          {playing ? (
            <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor">
              <rect x="5" y="4" width="3.5" height="12" rx="1" />
              <rect x="11.5" y="4" width="3.5" height="12" rx="1" />
            </svg>
          ) : (
            <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor">
              <path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" />
            </svg>
          )}
        </button>
        <span className="w-[92px] text-[13px] tabular-nums text-white/90">
          {clock(time)} / {clock(duration)}
        </span>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={time}
          aria-label="Vị trí video"
          onChange={(event) => {
            const v = video();
            if (v) v.currentTime = Number(event.target.value);
          }}
          className="h-1 min-w-0 flex-1 cursor-pointer accent-[var(--brand)]"
        />
        <button
          type="button"
          aria-pressed={muted}
          aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
          onClick={() => {
            const v = video();
            if (!v) return;
            v.muted = !v.muted;
            setMuted(v.muted);
          }}
          className={control}
        >
          <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8v4h3l4 3.5v-11L6 8H3Z" fill="currentColor" />
            {muted ? <path d="m13.5 8 4 4m0-4-4 4" /> : <path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5a7 7 0 0 1 0 10" />}
          </svg>
        </button>
        <button type="button" aria-pressed={captions} aria-label="Phụ đề" onClick={() => setCaptions((value) => !value)} className={cn(control, "text-[12px] font-bold")}>
          <span className={cn("rounded border px-1 leading-4", captions ? "border-white bg-white text-black" : "border-white/80")}>CC</span>
        </button>
        <button
          type="button"
          aria-label="Tốc độ phát"
          onClick={() => {
            const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;
            setSpeed(next);
            const v = video();
            if (v) v.playbackRate = next;
          }}
          className={cn(control, "w-12 text-[13px] font-semibold tabular-nums")}
        >
          {speed.toFixed(speed === 1 ? 1 : 2)}×
        </button>
        <button type="button" aria-label="Toàn màn hình video" onClick={() => void box.current?.requestFullscreen?.()} className={control}>
          <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────── questions ───────────────────────── */

function Options({ lesson, index, picked, onPick, compact, revealed }: { lesson: VideoLesson; index: number; picked: number | undefined; onPick: (option: number) => void; compact?: boolean; revealed: boolean }) {
  const question = lesson.questions[index]!;
  // Right and wrong show only once the learner asks for the result; until then a choice can still change.
  const answered = revealed;
  return (
    <div role="radiogroup" aria-label="Đáp án" className={cn("flex flex-col", compact ? "gap-2" : "gap-3")}>
      {question.options.map((text, option) => {
        const chosen = picked === option;
        const right = answered && option === question.answer;
        const wrong = answered && chosen && option !== question.answer;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={chosen}
            disabled={answered}
            onClick={() => onPick(option)}
            className={cn(
              "flex items-center gap-4 rounded-xl border text-left transition disabled:cursor-default",
              compact ? "px-4 py-2 text-[15px]" : "px-5 py-3 text-[17px]",
              right
                ? "border-[#2E7D4F]/40 bg-[rgba(46,125,79,0.08)]"
                : wrong
                  ? "border-[#B23A3A]/40 bg-[rgba(178,58,58,0.07)]"
                  : chosen
                    ? "border-[var(--brand-border)] bg-[var(--brand-soft)]"
                    : "border-[var(--app-border)] bg-[var(--app-surface)] enabled:hover:border-[var(--brand-border)]",
            )}
          >
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2"
              style={{ borderColor: right ? OK : wrong ? BAD : chosen ? "var(--brand)" : "rgb(203 213 225)" }}
            >
              {chosen || right ? <span className="h-2.5 w-2.5 rounded-full" style={{ background: right ? OK : wrong ? BAD : "var(--brand)" }} /> : null}
            </span>
            <span className="font-semibold tabular-nums text-slate-700 dark:text-neutral-200">{option + 1}.</span>
            <Ruby text={text} className="text-slate-900 dark:text-white" />
          </button>
        );
      })}
    </div>
  );
}

function Feedback({ lesson, index, picked, revealed }: { lesson: VideoLesson; index: number; picked: number | undefined; revealed: boolean }) {
  if (!revealed || picked === undefined) return null;
  const question = lesson.questions[index]!;
  const right = picked === question.answer;
  return (
    <div className="mt-4 rounded-xl bg-[var(--app-surface-2)] px-4 py-3 text-[14px] leading-6 text-slate-700 dark:text-neutral-200">
      <span className="font-semibold" style={{ color: right ? OK : BAD }}>
        {right ? "Đúng rồi." : `Chưa đúng. Đáp án là ${question.answer + 1}.`}
      </span>{" "}
      {question.explanation}
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */

export type LessonViewProps = {
  lesson: VideoLesson;
  heading: string;
  subtitle: string;
  crumb: string;
  /** Plays the lesson: reports the time a line starts at and registers how to jump to a line. */
  renderPlayer: (props: PlayerProps) => React.ReactNode;
  /** Shown beside "Làm lại" on the result screen. */
  nextAction?: React.ReactNode;
  initialTime?: number;
  /** Start with the dialogue text hidden, so the learner listens first. */
  hideScript?: boolean;
};

export function LessonView({ lesson, heading, subtitle, crumb, renderPlayer, nextAction, initialTime = 0, hideScript = false }: LessonViewProps) {
  const seekRef = React.useRef<((at: number) => void) | null>(null);
  const [time, setTime] = React.useState(initialTime);
  const [panel, setPanel] = React.useState<"script" | "words">("script");
  const [showMeaning, setShowMeaning] = React.useState(false);
  const [showScript, setShowScript] = React.useState(!hideScript);
  const [view, setView] = React.useState<"one" | "all">("one");
  const [index, setIndex] = React.useState(0);
  const [picked, setPicked] = React.useState<Record<number, number>>({});
  const [done, setDone] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);

  const total = lesson.questions.length;
  const correct = lesson.questions.filter((question, n) => picked[n] === question.answer).length;
  const current = [...lesson.lines].reverse().find((item) => item.at <= time);
  const pick = (n: number, option: number) => {
    if (!revealed) setPicked((value) => ({ ...value, [n]: option }));
  };
  const showResult = () => {
    setRevealed(true);
    setDone(true);
  };
  const seek = (at: number) => seekRef.current?.(at);
  const hasWords = lesson.words.length > 0;

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1360px] flex-col pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Crumbs
          items={[
            { label: "Luyện nghe", href: "/practice/listening" },
            { label: crumb },
          ]}
        />
      </div>

      <header className="mt-6 flex items-center gap-5">
        <IconTile size={72}>
          <span lang="ja" className={`${jp} text-[30px] font-bold`}>
            聴
          </span>
        </IconTile>
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">{heading}</h1>
          <p className="mt-1 text-[16px] text-slate-500 dark:text-neutral-400">{subtitle}</p>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_96px]">
        {/* Video + script */}
        <div className="flex min-w-0 flex-col gap-5">
          {renderPlayer({ lesson, time, onTime: setTime, seekRef })}
          <div className={cn(card, "p-4")}>
            <div className="flex items-center justify-between gap-3">
              <Tabs
                value={panel}
                onChange={setPanel}
                items={[
                  { id: "script", label: "Nội dung nghe" },
                  ...(hasWords ? [{ id: "words" as const, label: "Từ vựng" }] : []),
                ]}
              />
              {panel === "script" ? (
                <div className="flex items-center gap-4">
                  <button type="button" aria-pressed={showScript} onClick={() => setShowScript((value) => !value)} className="text-[13px] font-semibold text-slate-500 hover:text-[var(--brand-deep)]">
                    {showScript ? "Ẩn nội dung" : "Hiện nội dung"}
                  </button>
                  {showScript ? (
                    <button type="button" aria-pressed={showMeaning} onClick={() => setShowMeaning((value) => !value)} className="text-[13px] font-semibold text-slate-500 hover:text-[var(--brand-deep)]">
                      {showMeaning ? "Ẩn nghĩa" : "Hiện nghĩa"}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="mt-3 max-h-[260px] overflow-y-auto rounded-xl bg-[var(--app-surface-2)] p-2">
              {panel === "script" && !showScript ? (
                <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
                  <p className="text-[14px] text-slate-500 dark:text-neutral-400">Nội dung đang ẩn để bạn luyện nghe trước.</p>
                  <button type="button" onClick={() => setShowScript(true)} className={btnGhost}>
                    Hiện nội dung
                  </button>
                </div>
              ) : panel === "script" ? (
                <ul className="flex flex-col">
                  {lesson.lines.map((line) => {
                    const active = line === current;
                    return (
                      <li key={line.at}>
                        <button
                          type="button"
                          onClick={() => seek(line.at)}
                          className={cn("flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition", active ? "bg-[var(--app-surface)]" : "hover:bg-[var(--app-surface)]/60")}
                        >
                          <span
                            lang="ja"
                            className={cn(`${jp} mt-1.5 shrink-0 rounded-md px-2 py-0.5 text-[14px] font-semibold`, active ? "bg-[var(--brand-soft)] text-[var(--brand-deep)]" : "bg-[var(--app-surface)] text-slate-600")}
                          >
                            {line.speaker}：
                          </span>
                          <span className="min-w-0">
                            <Ruby text={line.text} className={cn("block text-[17px] leading-[2.1]", active ? "text-slate-950 dark:text-white" : "text-slate-700 dark:text-neutral-300")} />
                            {showMeaning ? <span className="block text-[13px] text-slate-500">{line.meaning}</span> : null}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul className="divide-y divide-[var(--app-border)]">
                  {lesson.words.map((word) => (
                    <li key={word.term} className="flex items-baseline gap-4 px-2.5 py-2.5">
                      <span lang="ja" className={`${jp} w-24 shrink-0 text-[18px] font-semibold text-slate-950 dark:text-white`}>
                        {word.term}
                      </span>
                      <span lang="ja" className={`${jp} w-28 shrink-0 text-[14px] text-slate-500`}>
                        {word.reading}
                      </span>
                      <span className="text-[15px] text-slate-700 dark:text-neutral-200">{word.meaning}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className={cn(card, "flex min-h-[520px] min-w-0 flex-col p-5")}>
          <Tabs
            value={view}
            onChange={(value) => {
              setView(value);
              setDone(false);
            }}
            items={[
              { id: "one", label: "Câu hỏi" },
              { id: "all", label: "Tất cả câu hỏi" },
            ]}
          />
          {done ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <p className="text-[15px] text-slate-500">Kết quả</p>
              <p className="mt-1 text-[44px] font-bold tabular-nums text-slate-950 dark:text-white">
                {correct}
                <span className="text-slate-400">/{total}</span>
              </p>
              <p className="text-[15px] text-slate-600 dark:text-neutral-300">{correct === total ? "Đúng hết. Giỏi lắm!" : "Xem lại nội dung nghe ở bên trái rồi làm lại nhé."}</p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPicked({});
                    setIndex(0);
                    setDone(false);
                    setRevealed(false);
                  }}
                  className={btnGhost}
                >
                  Làm lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView("one");
                    setIndex(0);
                    setDone(false);
                  }}
                  className={btnGhost}
                >
                  Xem đáp án
                </button>
                {nextAction}
              </div>
            </div>
          ) : view === "one" ? (
            <>
              <p className="mt-5 border-b border-[var(--app-border)] pb-3 text-[20px] font-bold tabular-nums">
                <span className="text-[var(--brand-deep)]">Câu {index + 1}</span>
                <span className="text-slate-950 dark:text-white"> / {total}</span>
              </p>
              <Ruby text={lesson.questions[index]!.prompt} className="mt-4 block text-[21px] font-medium leading-[2.1] text-slate-950 dark:text-white" />
              <div className="mt-4">
                <Options lesson={lesson} index={index} picked={picked[index]} onPick={(option) => pick(index, option)} revealed={revealed} />
              </div>
              <Feedback lesson={lesson} index={index} picked={picked[index]} revealed={revealed} />
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <button type="button" onClick={() => setIndex(index - 1)} disabled={index === 0} className={btnGhost}>
                  ← Câu trước
                </button>
                {index < total - 1 ? (
                  <button type="button" onClick={() => setIndex(index + 1)} className={btnSolid}>
                    Câu tiếp theo →
                  </button>
                ) : (
                  <button type="button" onClick={showResult} disabled={!revealed && Object.keys(picked).length < total} className={btnSolid}>
                    Xem kết quả
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <ol className="mt-5 flex max-h-[640px] flex-col gap-6 overflow-y-auto pr-1">
                {lesson.questions.map((question, n) => (
                  <li key={n}>
                    <div className="flex items-start gap-3">
                      <span className="mt-1.5 text-[15px] font-bold tabular-nums text-[var(--brand-deep)]">{n + 1}.</span>
                      <Ruby text={question.prompt} className="block text-[17px] font-medium leading-[2] text-slate-950 dark:text-white" />
                    </div>
                    <div className="mt-2">
                      <Options lesson={lesson} index={n} picked={picked[n]} onPick={(option) => pick(n, option)} compact revealed={revealed} />
                    </div>
                    <div>
                      <Feedback lesson={lesson} index={n} picked={picked[n]} revealed={revealed} />
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-auto flex justify-end pt-5">
                <button type="button" onClick={showResult} disabled={!revealed && Object.keys(picked).length < total} className={btnSolid}>
                  Xem kết quả
                </button>
              </div>
            </>
          )}
        </div>

        {/* Question rail */}
        <nav aria-label="Câu hỏi" className={cn(card, "flex flex-row flex-wrap items-center gap-2 p-3 xl:flex-col xl:py-4")}>
          <p className="whitespace-nowrap px-1 text-[15px] font-bold text-slate-950 dark:text-white xl:mb-2">Câu hỏi</p>
          {lesson.questions.map((question, n) => {
            const answer = picked[n];
            const active = view === "one" && !done && n === index;
            const tone = answer === undefined ? null : !revealed ? "var(--brand)" : answer === question.answer ? OK : BAD;
            return (
              <button
                key={n}
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => {
                  setView("one");
                  setDone(false);
                  setIndex(n);
                }}
                className={cn(
                  "flex h-10 w-12 items-center justify-center rounded-lg border text-[15px] font-semibold tabular-nums transition",
                  active ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-[var(--app-border)] bg-[var(--app-surface)] text-slate-700 hover:border-[var(--brand-border)] dark:text-neutral-200",
                )}
                style={
                  active || !tone
                    ? undefined
                    : revealed
                      ? { color: tone, borderColor: `${tone}66`, background: `${tone}12` }
                      : { color: "var(--brand-deep)", borderColor: "var(--brand-border)", background: "var(--brand-soft)" }
                }
              >
                {n + 1}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default function ListeningVideoPage() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const { lessons, loading } = useVideoLessons();
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson && loading) return <p className="mg-reset py-10 text-[15px] text-slate-500">Đang tải bài nghe…</p>;
  if (!lesson) {
    return (
      <p className="mg-reset py-10 text-[15px] text-slate-600">
        Không tìm thấy bài nghe.{" "}
        <WebLink href="/practice/listening" className="font-semibold text-[var(--brand-deep)] underline">
          Về Luyện nghe
        </WebLink>
      </p>
    );
  }
  const next = lessons[lessons.indexOf(lesson) + 1];
  return (
    <LessonView
      key={lesson.id}
      lesson={lesson}
      heading="Luyện nghe (Video)"
      subtitle={`${lesson.title} · ${lesson.topic} · Xem video và trả lời các câu hỏi.`}
      crumb={lesson.title}
      renderPlayer={(props) => <Player {...props} />}
      nextAction={
        next ? (
          <WebLink href={`/practice/listening/video/${next.id}`} className={btnSolid}>
            {next.title} →
          </WebLink>
        ) : null
      }
    />
  );
}
