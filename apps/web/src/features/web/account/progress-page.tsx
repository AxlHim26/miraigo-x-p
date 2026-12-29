import * as React from "react";

import { useLearnerProfile } from "@/features/auth/profile/use-learner-profile";
import { useCourseCompletions } from "@/features/courses/hooks/use-course-learning";
import { useDailyStudy } from "@/features/home/hooks/use-daily-study";
import { useHomeData } from "@/features/home/hooks/use-home-data";
import { studyWeek, useStudyTime } from "@/features/home/hooks/use-study-time";
import { Bar, Empty, Panel, PanelTitle, SubPage } from "@/features/web/account/account-shared";
import WebLink from "@/features/web/components/web-link";

const minutes = (seconds: number) => Math.floor(seconds / 60);

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Panel className="flex flex-col gap-1">
      <span className="text-[24px] font-bold tracking-tight text-slate-950 dark:text-white">{value}</span>
      <span className="text-[13px] text-slate-500 dark:text-neutral-400">{label}</span>
    </Panel>
  );
}

export default function ProgressPage() {
  const profile = useLearnerProfile();
  const daily = useDailyStudy();
  const { days } = useStudyTime();
  const courses = useHomeData();
  const completions = useCourseCompletions(courses.data ?? []);
  const week = studyWeek(days, false);
  const todayIndex = (new Date().getDay() + 6) % 7;
  const today = week[todayIndex]?.seconds ?? 0;
  const weekTotal = week.reduce((sum, day) => sum + day.seconds, 0);
  const max = Math.max(60, ...week.map(({ seconds }) => seconds));

  return (
    <SubPage title="Tiến độ học" subtitle="Thời gian học, chuỗi ngày học và mức hoàn thành khóa học.">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat value={`${daily.streak} ngày`} label="Học liên tiếp" />
        <Stat value={`${minutes(weekTotal)} phút`} label="Học trong tuần này" />
        <Stat value={`${minutes(today)} / ${profile.data.minutes}`} label="Phút học hôm nay" />
      </div>

      <Panel>
        <PanelTitle hint={today >= profile.data.minutes * 60 ? "Đã đạt mục tiêu" : undefined}>Tuần này</PanelTitle>
        <div className="flex h-36 items-end gap-3">
          {week.map(({ label, seconds }, index) => (
            <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${label}: ${minutes(seconds)} phút`}>
              <div className={index === todayIndex ? "w-full max-w-8 rounded-md bg-[var(--brand)]" : "w-full max-w-8 rounded-md bg-[var(--brand-soft)] dark:bg-white/15"}
                style={{ height: `${Math.max(4, (seconds / max) * 100)}%` }} />
              <span className={index === todayIndex ? "text-[12px] font-semibold text-slate-900 dark:text-white" : "text-[12px] text-slate-500"}>{label}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="p-0">
        <div className="px-5 pt-5"><PanelTitle>Khóa học</PanelTitle></div>
        {courses.isPending ? <p className="px-5 pb-5 text-[14px] text-slate-400">Đang tải…</p>
          : completions.length === 0 ? <div className="px-5 pb-5"><Empty>Chưa có khóa học nào.</Empty></div> : (
          <div className="divide-y divide-[var(--app-border)] border-t border-[var(--app-border)]">
            {completions.map(({ course, completed, total }) => (
              <WebLink key={course.id} href={`/courses/${course.id}`} className="block px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-white/5">
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15px] font-medium text-slate-900 dark:text-white">{course.name}</span>
                  <span className="shrink-0 text-[13px] text-slate-500">{completed} / {total} bài</span>
                </div>
                <Bar value={total ? completed / total : 0} />
              </WebLink>
            ))}
          </div>
        )}
      </Panel>
    </SubPage>
  );
}
