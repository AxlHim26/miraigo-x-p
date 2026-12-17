import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import * as React from "react";

import { getMediaUrl } from "@/components/ui/learner-detail";
import { getJlptAttempt, getJlptExam, saveJlptAnswer, submitJlptAttempt, updateJlptSection } from "@/features/practice/services/jlpt-service";
import type { JlptExamDetail, JlptPracticeQuestion, JlptSection } from "@/features/practice/types/jlpt-schema";
import { stripRuby } from "@/features/practice/utils/ruby";
import { Ruby } from "@/features/web/components/ruby-text";
import WebLink from "@/features/web/components/web-link";
import { useRouter } from "@/features/web/components/web-router";
import { isMockExamId, mockExamDetail } from "@/features/web/practice/jlpt-mock";
import { Crumbs, IconTile, jp } from "@/features/web/practice/jlpt-web-ui";
import { cn } from "@/features/web/styles/cn";
import { parseRouteId } from "@/shared/utils/route-id";

/* ───────────────────────── shared helpers ───────────────────────── */

const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Vietnamese skill name and its one-kanji mark, read from the Japanese section title. */
function skillOf(title: string) {
  const names: string[] = [];
  if (/文字|語彙/.test(title)) names.push("Từ vựng");
  if (/文法/.test(title)) names.push("Ngữ pháp");
  if (/読解/.test(title)) names.push("Đọc hiểu");
  if (/聴解/.test(title)) names.push("Nghe hiểu");
  const name = names.join(" · ") || title;
  const mark = /聴解/.test(title) ? "聴" : /文法/.test(title) ? "文" : /読解/.test(title) ? "読" : "語";
  const ja = title.replace(/言語知識/, "").replace(/[（）()]/g, "").replace(/^・/, "") || title;
  return { name, mark, ja };
}

const SPEEDS = [1, 0.75, 1.25];

function AudioBar({ url }: { url: string }) {
  const ref = React.useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [speed, setSpeed] = React.useState(1);
  const toggle = () => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) void audio.play();
    else audio.pause();
  };
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-[var(--app-surface-2)] px-5 py-3.5">
      <audio
        ref={ref}
        src={url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Tạm dừng" : "Phát"}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-white transition hover:bg-[var(--brand-deep)]"
      >
        {playing ? (
          <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
            <rect x="5" y="4" width="3.5" height="12" rx="1" />
            <rect x="11.5" y="4" width="3.5" height="12" rx="1" />
          </svg>
        ) : (
          <svg aria-hidden viewBox="0 0 20 20" className="ml-0.5 h-4 w-4" fill="currentColor">
            <path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" />
          </svg>
        )}
      </button>
      <span className="w-10 text-[13px] tabular-nums text-slate-600 dark:text-neutral-300">{clock(Math.floor(time))}</span>
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={0.1}
        value={time}
        aria-label="Vị trí bài nghe"
        onChange={(event) => {
          if (ref.current) ref.current.currentTime = Number(event.target.value);
        }}
        className="h-1 flex-1 cursor-pointer accent-[var(--brand)]"
      />
      <span className="w-10 text-right text-[13px] tabular-nums text-slate-600 dark:text-neutral-300">{clock(Math.floor(duration))}</span>
      <button
        type="button"
        onClick={() => {
          const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;
          setSpeed(next);
          if (ref.current) ref.current.playbackRate = next;
        }}
        aria-label="Tốc độ phát"
        className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 text-[13px] font-semibold tabular-nums text-slate-700 dark:text-neutral-200"
      >
        {speed.toFixed(speed === 1 ? 1 : 2)}×
      </button>
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="mg-reset fixed inset-0 z-[1300] flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()} className="w-full max-w-[420px] rounded-2xl bg-[var(--app-surface)] p-6">
        <h2 className="text-[19px] font-bold text-slate-950 dark:text-white">{title}</h2>
        {children}
      </div>
    </div>
  );
}

const btnGhost =
  "inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-5 text-[14px] font-semibold text-slate-700 transition hover:border-[var(--brand-border)] disabled:opacity-40 dark:text-neutral-200";
const btnSolid =
  "inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-6 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-40";


/* ───────────────────────── attempt state ───────────────────────── */

type SectionStatus = "NEW" | "IN_PROGRESS" | "SUBMITTED";

/** What the screens need from an attempt, whether it lives on the server or (for preview exams) in the page. */
type Attempt = {
  exam: JlptExamDetail;
  preview: boolean;
  /** The one part chosen on the exam page; null = "Làm toàn bộ đề", every part in a row. */
  only: number | null;
  open: boolean;
  activeSectionId: number | null;
  /** A part is being opened or submitted. */
  pending: boolean;
  failed: boolean;
  sectionLeft: (sectionId: number) => number;
  status: (sectionId: number) => SectionStatus;
  answerOf: (questionId: number) => string | null;
  start: (sectionId: number) => void;
  choose: (questionId: number, key: string) => void;
  leave: () => void;
  /** Submit this part; when it is the last one left, the whole attempt is submitted too. */
  submitSection: (sectionId: number) => void;
  resultHref: string | null;
};

function useTicker(active: boolean) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

function RemoteAttempt({ id, only }: { id: number; only: number | null }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const key = ["jlpt", "attempt", id] as const;
  const session = useQuery({ queryKey: key, queryFn: ({ signal }) => getJlptAttempt(id, signal), refetchOnWindowFocus: false });
  const exam = useQuery({
    queryKey: ["jlpt", "exam", session.data?.examId ?? null],
    queryFn: ({ signal }) => getJlptExam(session.data!.examId, signal),
    enabled: !!session.data,
    staleTime: 60_000,
  });
  const [activeSectionId, setActive] = React.useState<number | null>(null);
  const [picked, setPicked] = React.useState<Record<number, string>>({});
  const isOpen = session.data?.status === "IN_PROGRESS";
  const now = useTicker(isOpen);

  const action = useMutation({
    mutationFn: async (cmd: { type: "start" | "close"; sectionId: number } | { type: "answer"; questionId: number; key: string }) => {
      if (cmd.type === "answer") await saveJlptAnswer(id, { questionId: cmd.questionId, selectedOptionKey: cmd.key });
      else await updateJlptSection(id, cmd.sectionId, cmd.type === "start" ? "start" : "submit");
      let fresh = await getJlptAttempt(id);
      const sections = exam.data?.sections ?? [];
      const allDone = sections.length > 0 && sections.every((section) => fresh.sectionAttempts?.some((item) => item.sectionId === section.id && item.sectionStatus === "SUBMITTED"));
      // The last part closes the exam: submit it so it gets scored.
      if (cmd.type === "close" && allDone) {
        await submitJlptAttempt(id);
        fresh = await getJlptAttempt(id);
        void queryClient.invalidateQueries({ queryKey: ["jlpt-history"] });
      }
      return fresh;
    },
    onSuccess: (fresh, cmd) => {
      queryClient.setQueryData(key, fresh);
      if (cmd.type === "start") setActive(cmd.sectionId);
      if (cmd.type === "close") setActive(null);
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: key }),
  });

  if (session.isError || exam.isError) {
    return (
      <p className="mg-reset py-10 text-[15px] text-slate-600">
        Không tải được bài thi.{" "}
        <WebLink href="/practice/jlpt" className="font-semibold text-[var(--brand-deep)] underline">
          Về Luyện thi JLPT
        </WebLink>
      </p>
    );
  }
  const data = session.data;
  if (!data || !exam.data) return <p className="mg-reset py-10 text-[14px] text-slate-400">Đang tải bài thi…</p>;

  const elapsed = Math.max(0, Math.floor((now - session.dataUpdatedAt) / 1000));
  const totalLeft = Math.max(0, data.remainingSeconds - elapsed);
  const attempt: Attempt = {
    exam: exam.data,
    preview: false,
    only,
    open: isOpen && totalLeft > 0,
    activeSectionId,
    pending: action.isPending && action.variables?.type !== "answer",
    failed: action.isError,
    sectionLeft: (sectionId) => {
      const timer = data.sectionAttempts?.find((item) => item.sectionId === sectionId);
      return Math.max(0, Math.min(totalLeft, (timer?.remainingSeconds ?? 0) - elapsed));
    },
    status: (sectionId) => {
      const value = data.sectionAttempts?.find((item) => item.sectionId === sectionId)?.sectionStatus;
      return value === "SUBMITTED" ? "SUBMITTED" : value ? "IN_PROGRESS" : "NEW";
    },
    answerOf: (questionId) => picked[questionId] ?? data.answers.find((answer) => answer.questionId === questionId)?.selectedOptionKey ?? null,
    start: (sectionId) => action.mutate({ type: "start", sectionId }),
    choose: (questionId, value) => {
      setPicked((current) => ({ ...current, [questionId]: value }));
      action.mutate({ type: "answer", questionId, key: value });
    },
    leave: () => router.push(`/practice/jlpt/exam/${exam.data!.id}`),
    submitSection: (sectionId) => action.mutate({ type: "close", sectionId }),
    resultHref: isOpen ? null : `/practice/jlpt/attempt/${id}/result`,
  };
  return <AttemptScreen attempt={attempt} />;
}

/** TEMPORARY: preview exams (jlpt-mock.ts) run entirely in the page so the answer screen can be reviewed. */
function PreviewAttempt({ examId, only }: { examId: number; only: number | null }) {
  const exam = React.useMemo(() => mockExamDetail(examId)!, [examId]);
  const router = useRouter();
  const [startedAt] = React.useState(() => Date.now());
  const [sections, setSections] = React.useState<Record<number, { status: SectionStatus; startedAt: number }>>({});
  const [activeSectionId, setActive] = React.useState<number | null>(null);
  const [answers, setAnswers] = React.useState<Record<number, string>>({});
  const now = useTicker(true);
  const totalLeft = Math.max(0, exam.totalDurationMinutes * 60 - Math.floor((now - startedAt) / 1000));

  const attempt: Attempt = {
    exam,
    preview: true,
    only,
    open: totalLeft > 0,
    activeSectionId,
    pending: false,
    failed: false,
    sectionLeft: (sectionId) => {
      const section = exam.sections.find((item) => item.id === sectionId);
      const started = sections[sectionId]?.startedAt ?? now;
      return Math.max(0, Math.min(totalLeft, (section?.durationMinutes ?? 0) * 60 - Math.floor((now - started) / 1000)));
    },
    status: (sectionId) => sections[sectionId]?.status ?? "NEW",
    answerOf: (questionId) => answers[questionId] ?? null,
    start: (sectionId) => {
      setSections((current) => (current[sectionId] ? current : { ...current, [sectionId]: { status: "IN_PROGRESS", startedAt: Date.now() } }));
      setActive(sectionId);
    },
    choose: (questionId, value) => setAnswers((current) => ({ ...current, [questionId]: value })),
    leave: () => router.push(`/practice/jlpt/exam/${examId}`),
    submitSection: (sectionId) => {
      setSections((current) => ({ ...current, [sectionId]: { ...current[sectionId]!, status: "SUBMITTED" } }));
      setActive(null);
    },
    // Preview exams are not scored.
    resultHref: null,
  };
  return <AttemptScreen attempt={attempt} />;
}

/* ───────────────────────── screens ───────────────────────── */

function crumbsFor(exam: JlptExamDetail) {
  const level = exam.level.toUpperCase();
  return [
    { label: "Luyện thi JLPT", href: "/practice/jlpt" },
    { label: `JLPT ${level}`, href: `/practice/jlpt/${level.toLowerCase()}` },
    { label: exam.title, href: `/practice/jlpt/exam/${exam.id}` },
  ];
}

function AttemptScreen({ attempt }: { attempt: Attempt }) {
  const section = attempt.exam.sections.find((item) => item.id === attempt.activeSectionId);
  if (section && attempt.open && attempt.status(section.id) !== "SUBMITTED") {
    return <SectionScreen key={section.id} attempt={attempt} section={section} />;
  }
  return <Continue attempt={attempt} />;
}

/** No part open: open the chosen part, or the next part not yet submitted; when nothing is left, go to the result or the exam page. */
function Continue({ attempt }: { attempt: Attempt }) {
  const router = useRouter();
  const { exam, only } = attempt;
  const next = exam.sections.find((item) => (only === null || item.id === only) && attempt.status(item.id) !== "SUBMITTED");
  const started = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (attempt.pending) return;
    if (!attempt.open || !next) {
      router.replace(attempt.resultHref ?? `/practice/jlpt/exam/${exam.id}`);
      return;
    }
    if (started.current === next.id) return;
    started.current = next.id;
    attempt.start(next.id);
  }, [attempt, next, exam.id, router]);
  return (
    <p role="status" className="mg-reset py-10 text-[14px] text-slate-400">
      {attempt.failed ? "Không mở được phần thi. Hãy tải lại trang." : "Đang mở phần thi…"}
    </p>
  );
}

function TimerChip({ seconds }: { seconds: number }) {
  const low = seconds < 300;
  return (
    <span
      title="Thời gian còn lại của phần này"
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-[15px] font-semibold tabular-nums",
        low ? "border-[#B23A3A]/40 text-[#B23A3A]" : "border-[var(--app-border)] bg-[var(--app-surface)] text-slate-800 dark:text-neutral-100",
      )}
    >
      Còn lại: {clock(seconds)}
    </span>
  );
}

type Item = { question: JlptPracticeQuestion; no: number };
type Group = { no: number; items: Item[] };

/** Questions grouped by mondai (問題), from each question's partNumber. */
function groupsOf(section: JlptSection): Group[] {
  const groups: Group[] = [];
  section.questions.forEach((question, n) => {
    const no = question.partNumber ?? 1;
    const item = { question, no: question.questionNumber ?? n + 1 };
    const last = groups[groups.length - 1];
    if (last && last.no === no) last.items.push(item);
    else groups.push({ no, items: [item] });
  });
  return groups;
}

const PICK = "1・2・3・4から いちばん いい ものを ひとつ えらんで ください。";
const VOCAB_ASK = ["＿＿の ことばは ひらがなで どう かきますか。", "＿＿の ことばは どう かきますか。", "（　　）に なにが はいりますか。", "＿＿の ぶんと だいたい おなじ いみの ぶんが あります。"];
const GRAMMAR_ASK = ["（　　）に 何を 入れますか。", "★に 入る ものは どれですか。", "つぎの ぶんしょうを 読んで、（　　）に 入る ものを 考えて ください。"];

/** The standard JLPT instruction for a mondai, chosen from what its questions contain. */
function instructionFor(section: JlptSection, groups: Group[], group: Group) {
  const items = group.items;
  if (items.some((item) => item.question.audioUrl)) return `まず しつもんを きいて ください。それから はなしを きいて、${PICK}`;
  if (items.some((item) => item.question.passageText)) return `つぎの ぶんしょうを よんで、しつもんに こたえて ください。${PICK}`;
  const plain = groups.filter((item) => !item.items.some((x) => x.question.passageText || x.question.audioUrl));
  const order = plain.indexOf(group);
  const vocab = /文字|語彙/.test(section.title) && !/文法/.test(section.title);
  const grammar = /文法/.test(section.title) && !/文字|語彙/.test(section.title);
  const ask = vocab ? VOCAB_ASK[order] : grammar ? GRAMMAR_ASK[order] : undefined;
  return ask ? `${ask}${PICK}` : PICK;
}

function OptionGrid({ question, selected, onChoose, disabled, narrow }: { question: JlptPracticeQuestion; selected: string | null; onChoose: (key: string) => void; disabled: boolean; narrow: boolean }) {
  const longest = Math.max(...question.options.map((option) => stripRuby(option.text).length));
  return (
    <div role="radiogroup" aria-label="Đáp án" className={cn("grid gap-3", narrow ? "" : longest <= 2 ? "grid-cols-2 xl:grid-cols-4" : longest <= 5 ? "grid-cols-2 2xl:grid-cols-4" : longest <= 16 ? "sm:grid-cols-2" : "")}>
      {question.options.map((option, index) => {
        const on = selected === option.key;
        return (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChoose(option.key)}
            className={cn(
              "flex min-h-12 items-center gap-2.5 rounded-xl border px-4 py-2.5 text-left text-[17px] transition",
              on ? "border-[var(--brand-border)] bg-[var(--brand-soft)]" : "border-[var(--app-border)] bg-[var(--app-surface)] hover:border-[var(--brand-border)]",
            )}
          >
            <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-[var(--brand)]" : "border-slate-300")}>
              {on ? <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand)]" /> : null}
            </span>
            <span className="font-semibold tabular-nums text-slate-700 dark:text-neutral-200">{index + 1}.</span>
            <Ruby text={option.text} className="text-slate-900 dark:text-white" />
          </button>
        );
      })}
    </div>
  );
}

function QuestionBlock({ item, attempt, current, disabled, onFocus }: { item: Item; attempt: Attempt; current: boolean; disabled: boolean; onFocus: () => void }) {
  // Beside a passage the column is narrow: one option per row.
  const narrow = !!item.question.passageText;
  const { question } = item;
  const audio = getMediaUrl(question.audioUrl);
  return (
    <section id={`q-${question.id}`} className="scroll-mt-6 border-t border-[var(--app-border)] py-6 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex items-start gap-4">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[17px] font-bold tabular-nums transition",
            current ? "bg-[var(--brand)] text-white" : "bg-[var(--brand-soft)] text-[var(--brand-deep)]",
          )}
        >
          {item.no}
        </span>
        <div className="min-w-0 flex-1">
          {audio ? (
            <div className="mb-4">
              <AudioBar url={audio} />
            </div>
          ) : null}
          <Ruby text={question.prompt} className="block pt-1 text-[20px] font-medium leading-[2.1] text-slate-950 dark:text-white" />
          <div className="mt-4">
            <OptionGrid
              question={question}
              selected={attempt.answerOf(question.id)}
              disabled={disabled}
              narrow={narrow}
              onChoose={(key) => {
                onFocus();
                attempt.choose(question.id, key);
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionScreen({ attempt, section }: { attempt: Attempt; section: JlptSection }) {
  const { exam } = attempt;
  const skill = skillOf(section.title);
  const sectionNumber = exam.sections.findIndex((item) => item.id === section.id) + 1;
  const groups = React.useMemo(() => groupsOf(section), [section]);
  const [groupIndex, setGroupIndex] = React.useState(() => {
    const first = groups.findIndex((group) => group.items.some((item) => !attempt.answerOf(item.question.id)));
    return first < 0 ? 0 : first;
  });
  const [currentId, setCurrentId] = React.useState<number | null>(null);
  const [scrollTo, setScrollTo] = React.useState<number | null>(null);
  const [confirm, setConfirm] = React.useState(false);
  const top = React.useRef<HTMLDivElement>(null);

  const group = groups[groupIndex];
  const total = section.questions.length;
  const answered = section.questions.filter((item) => attempt.answerOf(item.id)).length;
  const left = attempt.sectionLeft(section.id);
  const lastPart = exam.sections.every((item) => item.id === section.id || attempt.status(item.id) === "SUBMITTED");
  // "Làm toàn bộ đề" goes on to the next part; a single part ends here.
  const handsOn = attempt.only === null && !lastPart;
  const disabled = attempt.pending || left === 0;

  React.useEffect(() => {
    if (scrollTo === null) return;
    document.getElementById(`q-${scrollTo}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [scrollTo, groupIndex]);

  // Time is up: hand the part in as it is.
  const timedOut = React.useRef(false);
  React.useEffect(() => {
    if (left > 0 || timedOut.current || attempt.pending) return;
    timedOut.current = true;
    attempt.submitSection(section.id);
  }, [left, attempt, section.id]);

  const showGroup = (next: number) => {
    setGroupIndex(Math.max(0, Math.min(groups.length - 1, next)));
    setScrollTo(null);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const jump = (index: number, questionId: number) => {
    setGroupIndex(index);
    setCurrentId(questionId);
    setScrollTo(questionId);
  };
  const closeConfirm = React.useCallback(() => setConfirm(false), []);

  // Questions of a mondai that share a passage are read side by side with it.
  const blocks = React.useMemo(() => {
    const list: { passage: string | null; items: Item[] }[] = [];
    group?.items.forEach((item) => {
      const passage = item.question.passageText ?? null;
      const prev = list[list.length - 1];
      if (prev && prev.passage === passage) prev.items.push(item);
      else list.push({ passage, items: [item] });
    });
    return list;
  }, [group]);

  const submitLabel = handsOn ? "Nộp phần này" : "Nộp bài";

  return (
    <div ref={top} className="mg-reset mx-auto flex w-full max-w-[1280px] scroll-mt-6 flex-col pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Crumbs items={crumbsFor(exam)} />
        <div className="flex items-center gap-3">
          <TimerChip seconds={left} />
          <button type="button" onClick={attempt.leave} className={btnGhost}>
            Thoát làm bài
          </button>
        </div>
      </div>

      <header className="mt-5 flex items-center gap-5">
        <IconTile size={72}>
          <span lang="ja" className={`${jp} text-[30px] font-bold`}>
            {skill.mark}
          </span>
        </IconTile>
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">
            {skill.name} <span className={jp}>({skill.ja})</span>
          </h1>
          <p className="mt-1 text-[16px] text-slate-500 dark:text-neutral-400">
            Phần {sectionNumber}/{exam.sections.length} · {section.durationMinutes} phút{attempt.preview ? " · đề mẫu" : ""}
          </p>
        </div>
      </header>

      {attempt.failed ? <p role="alert" className="mt-4 text-[14px] text-[#B23A3A]">Không lưu được. Kiểm tra kết nối rồi thử lại.</p> : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div role="tablist" aria-label="Mondai" className="flex flex-wrap gap-1 border-b border-[var(--app-border)]">
            {groups.map((item, index) => {
              const active = index === groupIndex;
              return (
                <button
                  key={item.no}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => showGroup(index)}
                  className={cn(
                    `${jp} -mb-px border-b-[3px] px-5 py-3 text-[17px] font-semibold transition`,
                    active ? "border-[var(--brand)] text-[var(--brand-deep)]" : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-neutral-200",
                  )}
                >
                  問題 {item.no}
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6">
            {group ? (
              <>
                <p lang="ja" className={`${jp} border-b border-[var(--app-border)] pb-5 text-[17px] leading-[1.9] text-slate-800 dark:text-neutral-100`}>
                  {instructionFor(section, groups, group)}
                </p>
                <div className="mt-6 flex flex-col gap-8">
                  {blocks.map((block, index) => {
                    const questions = (
                      <div className="min-w-0">
                        {block.items.map((item) => (
                          <QuestionBlock key={item.question.id} item={item} attempt={attempt} current={currentId === item.question.id} disabled={disabled} onFocus={() => setCurrentId(item.question.id)} />
                        ))}
                      </div>
                    );
                    return block.passage ? (
                      <div key={index} className="grid items-start gap-6 xl:grid-cols-2">
                        <div className="rounded-xl bg-[var(--app-surface-2)] px-6 py-5 xl:sticky xl:top-4">
                          <Ruby text={block.passage} className="block text-[18px] leading-[2.3] text-slate-900 dark:text-white" />
                        </div>
                        {questions}
                      </div>
                    ) : (
                      <React.Fragment key={index}>{questions}</React.Fragment>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-[15px] text-slate-500">Phần này chưa có câu hỏi.</p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button type="button" onClick={() => showGroup(groupIndex - 1)} disabled={groupIndex === 0} className={btnGhost}>
              ‹ Nhóm trước
            </button>
            {groupIndex < groups.length - 1 ? (
              <button type="button" onClick={() => showGroup(groupIndex + 1)} className={btnSolid}>
                Nhóm tiếp theo ›
              </button>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} disabled={attempt.pending} className={btnSolid}>
                {handsOn ? "Sang phần tiếp theo ›" : "Nộp bài"}
              </button>
            )}
          </div>
        </div>

        <aside className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 lg:sticky lg:top-4">
          <div className="flex items-baseline justify-between border-b border-[var(--app-border)] pb-4">
            <h2 className="text-[18px] font-bold text-slate-950 dark:text-white">Danh sách câu hỏi</h2>
            <span className="text-[13px] tabular-nums text-slate-500">
              {answered}/{total}
            </span>
          </div>
          <div className="mt-4 flex max-h-[min(56vh,520px)] flex-col gap-4 overflow-y-auto pr-1">
            {groups.map((item, index) => (
              <div key={item.no}>
                <p className="mb-2 text-[14px] text-slate-600 dark:text-neutral-300">
                  <span lang="ja" className={`${jp} font-semibold`}>
                    問題{item.no}
                  </span>{" "}
                  ({item.items.length > 1 ? `${item.items[0]!.no} – ${item.items[item.items.length - 1]!.no}` : item.items[0]!.no})
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {item.items.map(({ question, no }) => {
                    const current = currentId === question.id;
                    const done = !!attempt.answerOf(question.id);
                    return (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => jump(index, question.id)}
                        aria-label={`Câu ${no}${done ? ", đã chọn" : ""}`}
                        aria-current={current ? "step" : undefined}
                        className={cn(
                          "flex h-10 items-center justify-center rounded-lg border text-[14px] font-semibold tabular-nums transition",
                          current
                            ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                            : done
                              ? "border-transparent bg-[var(--brand-soft)] text-[var(--brand-deep)]"
                              : "border-[var(--app-border)] bg-[var(--app-surface)] text-slate-700 hover:border-[var(--brand-border)] dark:text-neutral-200",
                        )}
                      >
                        {no}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setConfirm(true)} disabled={attempt.pending} className={cn(btnSolid, "mt-5 w-full justify-center border-t border-[var(--app-border)]")}>
            {submitLabel}
          </button>
        </aside>
      </div>

      {confirm ? (
        <Modal title={handsOn ? "Nộp phần này và sang phần tiếp theo?" : lastPart ? "Nộp bài?" : "Nộp phần này?"} onClose={closeConfirm}>
          <p className="mt-2 text-[15px] text-slate-600 dark:text-neutral-300">
            Đã chọn {answered}/{total} câu.{answered < total ? ` Còn ${total - answered} câu chưa chọn.` : ""}{" "}
            {handsOn
              ? "Nộp rồi sẽ không quay lại phần này được."
              : lastPart
                ? attempt.preview
                  ? "Đây là đề mẫu nên không được chấm điểm."
                  : "Bài sẽ được chấm điểm."
                : "Nộp rồi sẽ không sửa được phần này."}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={closeConfirm} className={btnGhost}>
              Làm tiếp
            </button>
            <button
              type="button"
              disabled={attempt.pending}
              onClick={() => {
                setConfirm(false);
                attempt.submitSection(section.id);
              }}
              className={btnSolid}
            >
              {submitLabel}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/* ───────────────────────── route ───────────────────────── */

export default function JlptAttemptWeb() {
  const params = useLocalSearchParams<{ attemptId: string; section?: string }>();
  const only = params.section ? Number(params.section) || null : null;
  const preview = /^preview-(\d+)$/.exec(params.attemptId ?? "");
  if (preview) {
    const examId = Number(preview[1]);
    if (isMockExamId(examId)) return <PreviewAttempt key={`${examId}-${only}`} examId={examId} only={only} />;
  }
  const id = parseRouteId(params.attemptId);
  if (id === null) {
    return (
      <p className="mg-reset py-10 text-[15px] text-slate-600">
        Không tìm thấy bài thi.{" "}
        <WebLink href="/practice/jlpt" className="font-semibold text-[var(--brand-deep)] underline">
          Về Luyện thi JLPT
        </WebLink>
      </p>
    );
  }
  return <RemoteAttempt key={`${id}-${only}`} id={id} only={only} />;
}
