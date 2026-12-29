import { useQuery } from "@tanstack/react-query";

import { useCanCreateExams, useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { getJlptHistory } from "@/features/practice/services/jlpt-service";
import WebLink from "@/features/web/components/web-link";
import { useLevelTone, withAlpha } from "@/features/web/kanji/kanji-tones";
import { AttemptList, LEVEL_INFO, ScoreBar, Watermark } from "@/features/web/practice/jlpt-web-ui";

const LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;

function LevelCard({ id, score, passed, attempts }: { id: string; score: number; passed: boolean; attempts: number }) {
  const { tone } = useLevelTone(id);
  return (
    <WebLink
      href={`/practice/jlpt/${id.toLowerCase()}`}
      className="group relative flex min-h-[200px] flex-col overflow-hidden rounded-2xl border p-5 transition hover:-translate-y-0.5"
      style={{ backgroundColor: tone.soft, borderColor: withAlpha(tone.solid, 0.18) }}
    >
      <Watermark level={id} className="-right-1 -top-3 text-[104px]" />
      <span className="text-[34px] font-bold leading-none tracking-tight" style={{ color: tone.deep }}>
        {id}
      </span>
      <span className="mt-1.5 text-[14px] font-medium text-slate-600 dark:text-neutral-300">{LEVEL_INFO[id]?.name}</span>
      {passed ? (
        <span className="absolute bottom-[74px] right-5 rounded-full bg-[#2E7D4F] px-2.5 py-0.5 text-[11px] font-semibold text-white">Đã đạt</span>
      ) : null}
      <span className="relative mt-auto">
        <span className="flex items-baseline justify-between text-[13px]">
          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
            {score}
            <span className="font-normal text-slate-500">/180</span>
          </span>
          <span className="text-slate-500">{attempts ? `${attempts} lần` : "Chưa làm"}</span>
        </span>
        <ScoreBar level={id} score={score} className="mt-2" />
      </span>
    </WebLink>
  );
}

export default function JlptDashboard() {
  const { data: history = [], isLoading, isError } = useQuery({
    queryKey: ["jlpt-history"],
    queryFn: ({ signal }) => getJlptHistory(signal),
  });
  const canCreate = useCanCreateExams();
  const canReview = useCurrentUser().data?.role === "LECTURER";

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1100px] flex-col pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Luyện thi JLPT</h1>
          <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Đề theo cấu trúc thi thật, chấm theo thang 180.</p>
        </div>
        <div className="flex items-center gap-2 text-[14px] font-semibold">
          {canCreate ? (
            <WebLink
              href="/practice/jlpt/create-exam"
              className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2.5 text-slate-700 transition hover:border-[var(--brand-border)] dark:text-neutral-200"
            >
              Tạo đề
            </WebLink>
          ) : null}
          {canReview ? (
            <WebLink href="/account/review" className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-white transition hover:bg-[var(--brand-deep)]">
              Duyệt đề
            </WebLink>
          ) : null}
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {LEVELS.map((id) => {
          const attempts = history.filter((attempt) => attempt.level === id);
          return (
            <LevelCard
              key={id}
              id={id}
              attempts={attempts.length}
              score={Math.max(0, ...attempts.map((attempt) => attempt.totalScaledScore ?? 0))}
              passed={attempts.some((attempt) => attempt.passed)}
            />
          );
        })}
      </div>

      <section className="mt-12" aria-labelledby="jlpt-history">
        <h2 id="jlpt-history" className="mb-3 text-[17px] font-semibold text-slate-950 dark:text-white">
          Lịch sử làm bài
        </h2>
        {isLoading ? (
          <p className="text-[14px] text-slate-400">Đang tải…</p>
        ) : isError ? (
          <p className="text-[14px] text-[#B23A3A]">Không tải được lịch sử.</p>
        ) : (
          <AttemptList attempts={history} empty="Chưa làm đề nào." />
        )}
      </section>
    </div>
  );
}
