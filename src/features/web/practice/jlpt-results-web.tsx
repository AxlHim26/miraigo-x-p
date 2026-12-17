import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import * as React from "react";

import { getJlptHistory, getJlptResult } from "@/features/practice/services/jlpt-service";
import type { JlptAttemptResult, JlptAttemptResultQuestion } from "@/features/practice/types/jlpt-schema";
import { stripRuby } from "@/features/practice/utils/ruby";
import { Empty, Panel, PanelTitle, SubPage, primaryButton, secondaryButton } from "@/features/web/account/account-shared";
import { Ruby } from "@/features/web/components/ruby-text";
import WebLink from "@/features/web/components/web-link";
import { cn } from "@/features/web/styles/cn";
import { parseRouteId } from "@/shared/utils/route-id";

const good = "text-[#2F6B45] dark:text-[#9BD3AE]";
const bad = "text-[#B23A3A] dark:text-[#F08A8A]";
const resultHref = (attemptId: number) => `/practice/jlpt/attempt/${attemptId}/result`;
const reviewHref = (attemptId: number, sectionId?: number) =>
  `/practice/jlpt/attempt/${attemptId}/review${sectionId ? `?section=${sectionId}` : ""}`;

const groupNames: Record<string, string> = {
  KNOWLEDGE: "Kiến thức ngôn ngữ",
  KNOWLEDGE_READING: "Kiến thức ngôn ngữ và đọc hiểu",
  READING: "Đọc hiểu",
  LISTENING: "Nghe hiểu",
};
const partNames: Record<string, string> = { KNOWLEDGE: "từ vựng và ngữ pháp", READING: "đọc hiểu", LISTENING: "nghe hiểu" };

function PassPill({ passed }: { passed: boolean }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
      passed ? "bg-[#E7F0E9] text-[#2F6B45] dark:bg-[#21382A] dark:text-[#9BD3AE]" : "bg-[#F8E5E5] text-[#B23A3A] dark:bg-[#3A2424] dark:text-[#F08A8A]")}>
      {passed ? "Đạt" : "Chưa đạt"}
    </span>
  );
}

/** Score along its scale, with a tick at the pass mark. */
function Scale({ score, max, mark, passed }: { score: number; max: number; mark?: number; passed: boolean }) {
  const share = max > 0 ? Math.min(1, score / max) : 0;
  return (
    <div className="relative h-2 rounded-full bg-slate-100 dark:bg-white/10">
      <div className={cn("h-full rounded-full", passed ? "bg-[#4E9A69]" : "bg-[var(--brand)]")} style={{ width: `${share * 100}%` }} />
      {mark !== undefined && max > 0 ? (
        <span title={`Mức cần đạt ${mark}`} className="absolute -top-1 h-4 w-0.5 rounded bg-slate-500 dark:bg-neutral-300"
          style={{ left: `${Math.min(1, mark / max) * 100}%` }} />
      ) : null}
    </div>
  );
}

function formatDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function JlptHistoryWeb() {
  const query = useQuery({ queryKey: ["jlpt", "history"], queryFn: ({ signal }) => getJlptHistory(signal) });
  return (
    <SubPage wide back={{ href: "/practice/jlpt", label: "Luyện thi JLPT" }} title="Lịch sử làm bài"
      subtitle={query.data?.length ? `${query.data.length} lượt thi` : undefined}>
      {query.isPending ? <p className="text-[14px] text-slate-400">Đang tải…</p>
        : query.isError ? <p className={cn("text-[14px]", bad)}>Không tải được lịch sử làm bài.</p>
        : query.data.length === 0 ? <Empty>Chưa có lượt thi nào.</Empty> : (
          <Panel className="divide-y divide-[var(--app-border)] overflow-hidden p-0">
            {query.data.map((item) => {
              const done = item.status === "SUBMITTED";
              const date = formatDate(item.startedAt);
              return (
                <WebLink key={item.attemptId} href={done ? resultHref(item.attemptId) : `/practice/jlpt/attempt/${item.attemptId}`}
                  className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-white/5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[13px] font-bold text-[var(--brand-deep)] dark:bg-white/10 dark:text-[var(--brand)]">
                    {item.level}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium text-slate-900 dark:text-white">{item.examTitle}</span>
                    <span className="block text-[13px] text-slate-500 dark:text-neutral-400">{date ?? (done ? "Đã nộp" : "Đang làm")}</span>
                  </span>
                  {done && item.totalScaledScore != null ? (
                    <span className="flex items-center gap-3">
                      <span className="text-[15px] font-semibold tabular-nums text-slate-900 dark:text-white">
                        {item.totalScaledScore}{item.maxScaledScore ? <span className="font-normal text-slate-400">/{item.maxScaledScore}</span> : null}
                      </span>
                      {item.passed != null ? <PassPill passed={item.passed} /> : null}
                    </span>
                  ) : <span className="text-[13px] font-semibold text-[var(--brand-deep)] dark:text-[var(--brand)]">Làm tiếp</span>}
                  <ChevronRightRoundedIcon fontSize="small" className="text-slate-400" />
                </WebLink>
              );
            })}
          </Panel>
        )}
    </SubPage>
  );
}

function ScoreCard({ result }: { result: JlptAttemptResult }) {
  const correct = result.sections.reduce((sum, section) => sum + section.rawScore, 0);
  const total = result.sections.reduce((sum, section) => sum + section.rawMaxScore, 0);
  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-baseline gap-1">
          <span className={cn("text-[48px] font-bold leading-none tracking-tight tabular-nums", result.passed ? good : bad)}>{result.totalScaledScore}</span>
          {result.maxScaledScore ? <span className="text-[18px] text-slate-400">/{result.maxScaledScore}</span> : null}
        </p>
        <PassPill passed={result.passed} />
      </div>
      {result.maxScaledScore ? <Scale score={result.totalScaledScore} max={result.maxScaledScore} mark={result.passMark} passed={result.passed} /> : null}
      <dl className="grid grid-cols-2 gap-3 text-[13px]">
        <div>
          <dt className="text-slate-500 dark:text-neutral-400">Số câu đúng</dt>
          <dd className="text-[15px] font-semibold text-slate-900 dark:text-white">{correct}/{total}{total ? ` · ${Math.round((correct / total) * 100)}%` : ""}</dd>
        </div>
        {result.passMark !== undefined ? (
          <div>
            <dt className="text-slate-500 dark:text-neutral-400">Điểm đậu</dt>
            <dd className="text-[15px] font-semibold text-slate-900 dark:text-white">{result.passMark}/{result.maxScaledScore ?? "—"}</dd>
          </div>
        ) : null}
      </dl>
      {result.missingParts?.length ? (
        <p className="border-t border-[var(--app-border)] pt-3 text-[13px] text-slate-500 dark:text-neutral-400">
          Đề không có phần {result.missingParts.map((part) => partNames[part] ?? part).join(", ")} nên điểm đậu được quy đổi theo tỉ lệ, chỉ để tham khảo.
        </p>
      ) : null}
    </Panel>
  );
}

export function JlptResultWeb() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const id = parseRouteId(attemptId);
  const query = useQuery({ queryKey: ["jlpt", "result", id], queryFn: ({ signal }) => getJlptResult(id!, signal), enabled: id !== null });
  const result = query.data;

  return (
    <SubPage wide back={{ href: "/practice/jlpt/history", label: "Lịch sử làm bài" }}
      title={result?.examTitle ?? "Kết quả"} subtitle={result ? `Kết quả · ${result.level}` : undefined}
      action={result ? (
        <>
          <WebLink href={`/practice/jlpt/exam/${result.examId}`} className={secondaryButton}>Thi lại</WebLink>
          <WebLink href={reviewHref(result.attemptId)} className={primaryButton}>Xem đáp án</WebLink>
        </>
      ) : undefined}>
      {id === null ? <Empty>Không tìm thấy lượt thi.</Empty>
        : query.isPending ? <p className="text-[14px] text-slate-400">Đang tải…</p>
        : query.isError || !result ? <p className={cn("text-[14px]", bad)}>Không tải được kết quả.</p> : (
          <>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <ScoreCard result={result} />
              {result.scoreGroups?.length ? (
                <Panel>
                  <PanelTitle>Điểm theo từng mục</PanelTitle>
                  <div className="flex flex-col gap-5">
                    {result.scoreGroups.map((group) => (
                      <div key={group.code} className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between gap-3 text-[14px]">
                          <span className="font-medium text-slate-900 dark:text-white">{groupNames[group.code] ?? group.code}</span>
                          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{group.score}/{group.maxScore}</span>
                        </div>
                        <Scale score={group.score} max={group.maxScore} mark={group.minimum} passed={group.passed} />
                        <span className={cn("text-[13px]", group.passed ? good : bad)}>
                          {group.passed ? `Đạt mức sàn ${group.minimum}` : `Dưới mức sàn ${group.minimum}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </Panel>
              ) : null}
            </div>

            <Panel className="overflow-hidden p-0">
              <div className="px-5 pt-5"><PanelTitle>Từng phần thi</PanelTitle></div>
              <div className="divide-y divide-[var(--app-border)] border-t border-[var(--app-border)]">
                {result.sections.map((section, index) => {
                  const share = section.rawMaxScore ? section.rawScore / section.rawMaxScore : 0;
                  return (
                    <WebLink key={section.sectionId} href={reviewHref(result.attemptId, section.sectionId)}
                      className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-white/5">
                      <span className="w-5 text-[13px] font-semibold text-slate-400">{index + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span lang="ja" className="block truncate text-[15px] font-medium text-slate-900 dark:text-white">{section.title}</span>
                        <span className="mt-2 block max-w-[320px]"><Scale score={section.rawScore} max={section.rawMaxScore} passed={share >= 0.5} /></span>
                      </span>
                      <span className="text-right text-[13px] text-slate-500 dark:text-neutral-400">
                        <span className="block text-[15px] font-semibold tabular-nums text-slate-900 dark:text-white">{section.rawScore}/{section.rawMaxScore}</span>
                        câu đúng
                      </span>
                      <ChevronRightRoundedIcon fontSize="small" className="text-slate-400" />
                    </WebLink>
                  );
                })}
              </div>
            </Panel>
          </>
        )}
    </SubPage>
  );
}

type Entry = JlptAttemptResultQuestion & { sectionTitle: string; position: number };
const filters = [
  { id: "all", label: "Tất cả" },
  { id: "wrong", label: "Sai" },
  { id: "right", label: "Đúng" },
] as const;
type Filter = (typeof filters)[number]["id"];

function QuestionView({ entry }: { entry: Entry }) {
  const skipped = !entry.selectedOptionKey;
  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span lang="ja" className="text-[13px] text-slate-500 dark:text-neutral-400">{entry.sectionTitle}</span>
        <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
          entry.correct ? "bg-[#E7F0E9] text-[#2F6B45] dark:bg-[#21382A] dark:text-[#9BD3AE]" : "bg-[#F8E5E5] text-[#B23A3A] dark:bg-[#3A2424] dark:text-[#F08A8A]")}>
          {entry.correct ? "Trả lời đúng" : skipped ? "Bỏ qua" : "Trả lời sai"}
        </span>
      </div>
      {entry.passageText ? (
        <div className="rounded-lg bg-slate-50 px-4 py-3 text-[16px] leading-8 text-slate-700 dark:bg-white/5 dark:text-neutral-200">
          <Ruby text={entry.passageText} />
        </div>
      ) : null}
      <p className="text-[18px] leading-9 text-slate-900 dark:text-white">
        <span className="mr-2 text-[13px] font-semibold text-slate-400">Câu {entry.questionNumber ?? entry.position}</span>
        <Ruby text={entry.prompt} />
      </p>
      <ol className="grid gap-2 sm:grid-cols-2">
        {entry.options.map((option) => {
          const correct = option.key === entry.correctOptionKey;
          const picked = option.key === entry.selectedOptionKey;
          return (
            <li key={option.key} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2.5 text-[16px]",
              correct ? "border-[#9BC8A9] bg-[#E7F0E9] text-[#1F4F31] dark:border-[#2F6B45] dark:bg-[#21382A] dark:text-[#CFE9D7]"
                : picked ? "border-[#E3A9A9] bg-[#F8E5E5] text-[#7A2424] dark:border-[#7A3434] dark:bg-[#3A2424] dark:text-[#F5C6C6]"
                : "border-[var(--app-border)] text-slate-700 dark:text-neutral-200")}>
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                correct ? "bg-[#2F6B45] text-white" : picked ? "bg-[#B23A3A] text-white" : "bg-slate-100 text-slate-500 dark:bg-white/10")}>
                {correct ? "✓" : picked ? "✕" : option.key}
              </span>
              <span className="min-w-0 flex-1"><Ruby text={option.text} /></span>
              {picked && !correct ? <span className="text-[12px] font-semibold">Bạn chọn</span> : null}
            </li>
          );
        })}
      </ol>
      <div className="rounded-lg bg-[#FBF5E8] px-4 py-3 text-[14px] leading-6 text-[#6B4E16] dark:bg-[#3A2E17] dark:text-[#E9CF9A]">
        <span className="font-semibold">Giải thích. </span>
        {entry.explanation ? stripRuby(entry.explanation)
          : `Đáp án đúng là ${entry.correctOptionKey}. ${stripRuby(entry.options.find((option) => option.key === entry.correctOptionKey)?.text ?? "")}`}
      </div>
    </Panel>
  );
}

export function JlptReviewWeb() {
  const { attemptId, section } = useLocalSearchParams<{ attemptId: string; section?: string }>();
  const id = parseRouteId(attemptId);
  const sectionId = section ? Number(section) : null;
  const [filter, setFilter] = React.useState<Filter>("all");
  const [index, setIndex] = React.useState(0);
  const query = useQuery({ queryKey: ["jlpt", "result", id], queryFn: ({ signal }) => getJlptResult(id!, signal), enabled: id !== null });

  const all = React.useMemo<Entry[]>(() => (query.data?.sections ?? [])
    .filter((item) => sectionId === null || item.sectionId === sectionId)
    .flatMap((item) => item.questions.map((question, position) => ({ ...question, sectionTitle: item.title, position: position + 1 }))), [query.data, sectionId]);
  const counts: Record<Filter, number> = { all: all.length, wrong: all.filter((entry) => !entry.correct).length, right: all.filter((entry) => entry.correct).length };
  const shown = filter === "all" ? all : all.filter((entry) => entry.correct === (filter === "right"));
  const at = Math.min(index, Math.max(0, shown.length - 1));
  const current = shown[at];

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (event.key === "ArrowRight") setIndex((value) => Math.min(value + 1, shown.length - 1));
      if (event.key === "ArrowLeft") setIndex((value) => Math.max(value - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown.length]);

  const sectionTitle = sectionId !== null ? query.data?.sections.find((item) => item.sectionId === sectionId)?.title : undefined;

  return (
    <SubPage wide back={{ href: id !== null ? resultHref(id) : "/practice/jlpt/history", label: "Kết quả" }}
      title="Đáp án và giải thích"
      subtitle={query.data ? <span lang="ja">{query.data.examTitle}{sectionTitle ? ` · ${sectionTitle}` : ""}</span> : undefined}>
      {id === null ? <Empty>Không tìm thấy lượt thi.</Empty>
        : query.isPending ? <p className="text-[14px] text-slate-400">Đang tải…</p>
        : query.isError ? <p className={cn("text-[14px]", bad)}>Không tải được đáp án.</p> : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="flex min-w-0 flex-col gap-4">
              {current ? <QuestionView entry={current} /> : <Empty>Không có câu nào trong mục này.</Empty>}
              {shown.length ? (
                <div className="flex items-center justify-between gap-3">
                  <button type="button" disabled={at <= 0} onClick={() => setIndex(at - 1)} className={secondaryButton}>← Câu trước</button>
                  <span className="text-[13px] tabular-nums text-slate-500">{at + 1} / {shown.length}</span>
                  <button type="button" disabled={at >= shown.length - 1} onClick={() => setIndex(at + 1)} className={primaryButton}>Câu sau →</button>
                </div>
              ) : null}
            </div>

            <Panel className="flex flex-col gap-4 lg:sticky lg:top-0">
              <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
                {filters.map((item) => (
                  <button key={item.id} type="button" role="tab" aria-selected={filter === item.id}
                    onClick={() => { setFilter(item.id); setIndex(0); }}
                    className={cn("rounded-lg px-2 py-1.5 text-[13px] font-medium transition",
                      filter === item.id ? "bg-[var(--app-surface)] text-slate-900 shadow-sm dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-neutral-400")}>
                    {item.label} <span className="tabular-nums text-slate-400">{counts[item.id]}</span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {shown.map((entry, position) => (
                  <button key={entry.questionId} type="button" aria-label={`Câu ${position + 1}, ${entry.correct ? "đúng" : "sai"}`}
                    aria-current={position === at} onClick={() => setIndex(position)}
                    className={cn("h-9 rounded-md text-[13px] font-semibold tabular-nums transition",
                      entry.correct ? "bg-[#E7F0E9] text-[#2F6B45] dark:bg-[#21382A] dark:text-[#9BD3AE]" : "bg-[#F8E5E5] text-[#B23A3A] dark:bg-[#3A2424] dark:text-[#F08A8A]",
                      position === at && "ring-2 ring-slate-900 ring-offset-1 dark:ring-white dark:ring-offset-0")}>
                    {position + 1}
                  </button>
                ))}
              </div>
              <p className="text-[12px] text-slate-400">Dùng phím ← → để chuyển câu.</p>
            </Panel>
          </div>
        )}
    </SubPage>
  );
}
