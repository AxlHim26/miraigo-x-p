import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import * as React from "react";

import { getMediaUrl, VOICE_CREDIT } from "@/components/ui/learner-detail";
import {
  getReviewExam, getReviewExams, reviewExamsKey, reviewStatusNames, submitReview,
  type ReviewDetail, type ReviewStatus,
} from "@/features/lecturer/services/review-service";
import { stripRuby } from "@/features/practice/utils/ruby";
import { Empty, Panel, Segments, SubPage, primaryButton } from "@/features/web/account/account-shared";
import WebLink from "@/features/web/components/web-link";
import { useRouter } from "@/features/web/components/web-router";
import { cn } from "@/features/web/styles/cn";
import { parseRouteId } from "@/shared/utils/route-id";

const statusStyles: Record<ReviewStatus, string> = {
  PENDING: "bg-[#FBF0D9] text-[#8A5A05] dark:bg-[#3A2E17] dark:text-[#E9B35A]",
  APPROVED: "bg-[#E7F0E9] text-[#2F6B45] dark:bg-[#21382A] dark:text-[#9BD3AE]",
  REJECTED: "bg-[#F8E5E5] text-[#B23A3A] dark:bg-[#3A2424] dark:text-[#F08A8A]",
};

function StatusPill({ status }: { status: ReviewStatus }) {
  return <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", statusStyles[status])}>{reviewStatusNames[status]}</span>;
}

const filters = ["Chờ duyệt", "Đã duyệt", "Bị từ chối"] as const;
const filterStatus: Record<(typeof filters)[number], ReviewStatus> = { "Chờ duyệt": "PENDING", "Đã duyệt": "APPROVED", "Bị từ chối": "REJECTED" };

export function ReviewListPage() {
  const [filter, setFilter] = React.useState<(typeof filters)[number]>("Chờ duyệt");
  const query = useQuery({ queryKey: reviewExamsKey, queryFn: ({ signal }) => getReviewExams(signal) });
  const exams = (query.data ?? []).filter((exam) => exam.reviewStatus === filterStatus[filter]);
  const pending = query.data?.filter((exam) => exam.reviewStatus === "PENDING").length ?? 0;

  return (
    <SubPage title="Duyệt đề thi" subtitle={query.data ? `${pending} đề đang chờ duyệt` : "Đề JLPT do AI hoặc giảng viên tạo, cần duyệt trước khi học viên làm."}>
      <Segments options={filters} value={filter} onChange={setFilter} />
      {query.isPending ? <p className="text-[14px] text-slate-400">Đang tải…</p>
        : query.isError ? <p className="text-[14px] text-[#B23A3A]">Không tải được danh sách đề.</p>
        : exams.length === 0 ? <Empty>Không có đề nào ở mục này.</Empty> : (
          <Panel className="divide-y divide-[var(--app-border)] overflow-hidden p-0">
            {exams.map((exam) => (
              <WebLink key={exam.id} href={`/account/review/${exam.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-white/5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[13px] font-bold text-[var(--brand-deep)] dark:bg-white/10 dark:text-[var(--brand)]">
                  {exam.level}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-slate-900 dark:text-white">{exam.title}</span>
                  <span className="block truncate text-[13px] text-slate-500 dark:text-neutral-400">
                    {exam.questionCount} câu{exam.reviewedBy ? ` · ${exam.reviewedBy}` : ""}
                  </span>
                </span>
                <ChevronRightRoundedIcon fontSize="small" className="text-slate-400" />
              </WebLink>
            ))}
          </Panel>
        )}
    </SubPage>
  );
}

type Question = ReviewDetail["sections"][number]["questions"][number];

function QuestionCard({ question }: { question: Question }) {
  const audio = getMediaUrl(question.audioUrl);
  return (
    <div className="px-5 py-5">
      {audio ? (
        <div className="mb-3">
          <audio controls src={audio} className="w-full" />
          <p className="mt-1 text-[12px] text-slate-400">{VOICE_CREDIT}</p>
        </div>
      ) : null}
      {question.passageText ? (
        <p className="mb-3 whitespace-pre-line rounded-lg bg-slate-50 px-4 py-3 text-[15px] leading-7 text-slate-700 dark:bg-white/5 dark:text-neutral-200">
          {stripRuby(question.passageText)}
        </p>
      ) : null}
      <p className="mb-3 text-[16px] leading-7 text-slate-900 dark:text-white">
        <span className="mr-2 text-[13px] font-semibold text-slate-400">Câu {question.number}</span>
        {stripRuby(question.prompt)}
      </p>
      <ol className="grid gap-2 sm:grid-cols-2">
        {question.options.map((option) => {
          const correct = option.key === question.correctOptionKey;
          return (
            <li key={option.key} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2 text-[15px]",
              correct ? "border-[#9BC8A9] bg-[#E7F0E9] text-[#1F4F31] dark:border-[#2F6B45] dark:bg-[#21382A] dark:text-[#CFE9D7]"
                : "border-[var(--app-border)] text-slate-700 dark:text-neutral-200")}>
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                correct ? "bg-[#2F6B45] text-white" : "bg-slate-100 text-slate-500 dark:bg-white/10")}>
                {correct ? <CheckRoundedIcon sx={{ fontSize: 14 }} /> : option.key}
              </span>
              <span className="min-w-0">{stripRuby(option.text)}</span>
            </li>
          );
        })}
      </ol>
      {!question.correctOptionKey ? <p className="mt-2 text-[13px] font-medium text-[#B23A3A]">Câu này chưa có đáp án.</p> : null}
      {question.explanation ? <p className="mt-3 text-[13px] leading-6 text-slate-500 dark:text-neutral-400">{question.explanation}</p> : null}
    </div>
  );
}

export function ReviewDetailPage() {
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const id = parseRouteId(examId);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [comment, setComment] = React.useState("");
  const query = useQuery({ queryKey: [...reviewExamsKey, id], queryFn: ({ signal }) => getReviewExam(id!, signal), enabled: id !== null });
  const review = useMutation({
    mutationFn: (decision: "APPROVED" | "REJECTED") => submitReview(id!, decision, comment),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: reviewExamsKey });
      router.replace("/account/review");
    },
  });
  const exam = query.data?.exam;
  const missingKeys = query.data?.sections.flatMap((section) => section.questions).filter((question) => !question.correctOptionKey).length ?? 0;

  return (
    <SubPage back={{ href: "/account/review", label: "Duyệt đề thi" }} title={exam?.title ?? "Duyệt đề thi"}
      subtitle={exam ? (
        <span className="flex flex-wrap items-center gap-2">
          <StatusPill status={exam.reviewStatus} />
          <span>{exam.level} · {exam.questionCount} câu{exam.reviewedBy ? ` · duyệt bởi ${exam.reviewedBy}` : ""}</span>
        </span>
      ) : undefined}>
      {id === null ? <Empty>Không tìm thấy đề.</Empty>
        : query.isPending ? <p className="text-[14px] text-slate-400">Đang tải…</p>
        : query.isError || !query.data ? <p className="text-[14px] text-[#B23A3A]">Không tải được đề.</p> : (
          <>
            {exam?.reviewComment ? (
              <Panel className="text-[14px] text-slate-700 dark:text-neutral-200">
                <span className="font-semibold">Nhận xét: </span>{exam.reviewComment}
              </Panel>
            ) : null}
            {missingKeys ? <p className="text-[14px] font-medium text-[#B23A3A]">{missingKeys} câu chưa có đáp án.</p> : null}

            {query.data.sections.map((section) => (
              <section key={section.id} className="flex flex-col gap-3">
                <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
                  {section.title} <span className="font-normal text-slate-400">· {section.questions.length} câu</span>
                </h2>
                <Panel className="divide-y divide-[var(--app-border)] overflow-hidden p-0">
                  {section.questions.map((question) => <QuestionCard key={question.id} question={question} />)}
                </Panel>
              </section>
            ))}

            <Panel className="sticky bottom-4 flex flex-col gap-3 p-3 shadow-[0_12px_32px_-18px_rgba(15,23,42,0.35)]">
              <textarea aria-label="Nhận xét của giảng viên" placeholder="Nhận xét (bắt buộc khi từ chối)" value={comment}
                onChange={(event) => setComment(event.target.value)} maxLength={2000} rows={1}
                className="min-h-10 w-full resize-y rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-[15px] text-slate-900 outline-none focus:border-[var(--brand)] dark:text-white" />
              <div className="flex flex-wrap items-center justify-end gap-2">
                {review.isError ? <p className="mr-auto text-[14px] text-[#B23A3A]">Chưa gửi được kết luận. Hãy thử lại.</p> : null}
                <button type="button" disabled={review.isPending || !comment.trim()} onClick={() => review.mutate("REJECTED")}
                  title={comment.trim() ? undefined : "Nhập nhận xét để từ chối"}
                  className="h-10 rounded-lg border border-[var(--app-border)] px-4 text-[14px] font-semibold text-[#B23A3A] transition hover:border-[#E3A9A9] disabled:opacity-50 dark:text-[#F08A8A]">
                  Từ chối
                </button>
                <button type="button" disabled={review.isPending} onClick={() => review.mutate("APPROVED")} className={primaryButton}>
                  {review.isPending ? "Đang gửi…" : "Duyệt đề"}
                </button>
              </div>
            </Panel>
          </>
        )}
    </SubPage>
  );
}
