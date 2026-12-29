import { env } from '@/core/config/env';
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";

import { useCanCreateExams } from "@/features/auth/hooks/use-current-user";
import { getJlptHistory, getPublishedExams, startJlptAttempt, type JlptExam } from "@/features/practice/services/jlpt-service";
import WebLink from "@/features/web/components/web-link";
import { useRouter } from "@/features/web/components/web-router";
import { isMockExamId, MOCK_EXAMS } from "@/features/web/practice/jlpt-mock";
import { AttemptList, Crumbs, IconTile, LEVEL_INFO, SectionTitle, jp } from "@/features/web/practice/jlpt-web-ui";
import { cn } from "@/features/web/styles/cn";

const LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;
const DESC: Record<string, string> = {
  N5: "Tiếng Nhật cơ bản",
  N4: "Tiếng Nhật sơ cấp",
  N3: "Tiếng Nhật trung cấp",
  N2: "Tiếng Nhật trung cao cấp",
  N1: "Tiếng Nhật cao cấp",
};

function ExamRow({ exam, done, best, onStart, starting }: { exam: JlptExam; done: boolean; best: number | null; onStart: () => void; starting: boolean }) {
  const href = `/practice/jlpt/exam/${exam.id}`;
  return (
    <li
      className={cn(
        "relative flex items-center gap-5 rounded-2xl border px-5 py-4 transition",
        done ? "border-[var(--brand-border)]" : "border-[var(--app-border)] bg-[var(--app-surface)] hover:border-[var(--brand-border)]",
      )}
      style={done ? { backgroundColor: "color-mix(in srgb, var(--brand-soft) 55%, transparent)" } : undefined}
    >
      <IconTile>
        <span lang="ja" className={`${jp} text-[18px] font-bold leading-none`}>
          {exam.examMonth}
          <span className="text-[11px]">月</span>
        </span>
      </IconTile>
      <div className="min-w-0 flex-1">
        <WebLink href={href} className="block truncate text-[17px] font-semibold text-slate-950 after:absolute after:inset-0 dark:text-white">
          {exam.title}
        </WebLink>
        <p className="mt-1 text-[14px] text-slate-500 dark:text-neutral-400">
          Kỳ thi {exam.examMonth}/{exam.examYear} · {exam.totalDurationMinutes} phút
          {best != null ? <span className="font-medium text-slate-700 dark:text-neutral-200"> · Cao nhất {best}/180</span> : null}
        </p>
      </div>
      {done ? (
        <span className="relative inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--brand-soft)] px-4 text-[14px] font-semibold text-[var(--brand-deep)]">
          ✓ Đã làm
        </span>
      ) : (
        <button
          type="button"
          onClick={onStart}
          disabled={starting}
          className="relative z-10 inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-50"
        >
          Bắt đầu
        </button>
      )}
      <ChevronRightRoundedIcon className="text-slate-400" />
    </li>
  );
}

export default function JlptLevelWeb() {
  const canCreate = useCanCreateExams();
  const params = useLocalSearchParams<{ level: string }>();
  const level = LEVELS.find((item) => item.toLowerCase() === params.level?.toLowerCase());
  const router = useRouter();
  const queryClient = useQueryClient();

  const exams = useQuery({ queryKey: ["jlpt", "published-exams"], queryFn: getPublishedExams, enabled: !!level });
  const history = useQuery({ queryKey: ["jlpt-history"], queryFn: ({ signal }) => getJlptHistory(signal), enabled: !!level });
  const start = useMutation({
    mutationFn: (examId: number) => startJlptAttempt(examId),
    onSuccess: (session) => {
      queryClient.setQueryData(["jlpt", "attempt", session.attemptId], session);
      void queryClient.invalidateQueries({ queryKey: ["jlpt-history"] });
      router.push(`/practice/jlpt/attempt/${session.attemptId}`);
    },
  });

  if (!level) {
    return (
      <div className="mg-reset mx-auto w-full max-w-[1100px] py-10 text-[15px] text-slate-500">
        Cấp độ JLPT không hợp lệ. <WebLink href="/practice/jlpt" className="font-semibold text-[var(--brand-deep)]">Về Luyện thi JLPT</WebLink>
      </div>
    );
  }

  // TEMPORARY: preview exams while the server has none published (see jlpt-mock.ts).
  const isMock = env.demoMode && !exams.isPending && !exams.isError && (exams.data?.length ?? 0) === 0;
  const levelExams = (isMock ? MOCK_EXAMS : (exams.data ?? [])).filter((exam) => exam.level.toUpperCase() === level);
  const attempts = (history.data ?? []).filter((attempt) => attempt.level === level);
  const doneIds = new Set(attempts.filter((attempt) => attempt.status === "SUBMITTED").map((attempt) => attempt.examId));
  const doneCount = levelExams.filter((exam) => doneIds.has(exam.id)).length;
  const percent = levelExams.length ? Math.round((doneCount / levelExams.length) * 100) : 0;

  const begin = (exam: JlptExam) => {
    // Preview exams open the answer screen without saving anything.
    if (isMockExamId(exam.id)) router.push(`/practice/jlpt/attempt/preview-${exam.id}`);
    else start.mutate(exam.id);
  };

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1100px] flex-col pb-14">
      <Crumbs items={[{ label: "Luyện thi JLPT", href: "/practice/jlpt" }, { label: `JLPT ${level}` }]} />

      <header className="mt-7 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <IconTile size={88}>
            <span className="text-[34px] font-bold tracking-tight">{level}</span>
          </IconTile>
          <div>
            <h1 className="text-[30px] font-bold tracking-tight text-slate-950 dark:text-white">JLPT {level}</h1>
            <p className="mt-1 text-[16px] text-slate-500 dark:text-neutral-400">
              {DESC[level]} · {attempts.length ? `Đã làm ${attempts.length} lần` : `Điểm đậu ${LEVEL_INFO[level]!.pass}/180`}
            </p>
          </div>
        </div>
        <div className="w-full max-w-[360px] rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-5 py-4">
          <p className="text-[13px] text-slate-500 dark:text-neutral-400">Tiến độ</p>
          <p className="mt-0.5 text-[20px] font-bold tabular-nums text-slate-950 dark:text-white">
            {doneCount} / {levelExams.length} đề
          </p>
          <div className="mt-2 flex items-center gap-4">
            <div className="h-2 flex-1 rounded-full bg-[var(--app-surface-2)]">
              <div className="h-2 rounded-full bg-[var(--brand)]" style={{ width: `${Math.max(percent, doneCount ? 4 : 0)}%` }} />
            </div>
            <span className="text-[13px] font-semibold tabular-nums text-slate-700 dark:text-neutral-200">{percent}%</span>
          </div>
        </div>
      </header>

      <section aria-labelledby="jlpt-exams" className="mt-10">
        <SectionTitle id="jlpt-exams">Danh sách đề thi</SectionTitle>
        {isMock ? <p className="-mt-2 mb-3 text-[12px] font-semibold text-[#B7791F]">Đang hiển thị đề mẫu</p> : null}
        {start.isError ? <p role="alert" className="mb-3 text-[14px] text-[#B23A3A]">Chưa mở được bài thi. Hãy thử lại.</p> : null}
        {exams.isPending ? (
          <p className="text-[14px] text-slate-400">Đang tải…</p>
        ) : exams.isError ? (
          <p className="text-[14px] text-[#B23A3A]">Không tải được danh sách đề.</p>
        ) : levelExams.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--app-border)] px-5 py-6 text-center text-[14px] text-slate-500">
            Chưa có đề {level}.
            {canCreate ? (
              <>
                {" "}
                <WebLink href="/practice/jlpt/create-exam" className="font-semibold text-[var(--brand-deep)] hover:underline">
                  Tạo đề
                </WebLink>
              </>
            ) : null}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {levelExams.map((exam) => {
              const done = attempts.filter((attempt) => attempt.examId === exam.id);
              return (
                <ExamRow
                  key={exam.id}
                  exam={exam}
                  done={doneIds.has(exam.id)}
                  best={done.length ? Math.max(...done.map((attempt) => attempt.totalScaledScore ?? 0)) : null}
                  onStart={() => begin(exam)}
                  starting={start.isPending}
                />
              );
            })}
          </ul>
        )}
      </section>

      {attempts.length ? (
        <section aria-labelledby="jlpt-level-history" className="mt-10">
          <SectionTitle id="jlpt-level-history">Bài đã làm</SectionTitle>
          <AttemptList attempts={attempts.slice(0, 6)} showLevel={false} empty="" />
        </section>
      ) : null}
    </div>
  );
}
