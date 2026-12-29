import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import * as React from "react";

import { useCourseCompletions } from "@/features/courses/hooks/use-course-learning";
import { courseLevel } from "@/features/courses/utils/course-navigation";
import { useDailyStudy } from "@/features/home/hooks/use-daily-study";
import { useHomeData } from "@/features/home/hooks/use-home-data";
import { useStudyTime } from "@/features/home/hooks/use-study-time";
import { Bar, Panel, SubPage } from "@/features/web/account/account-shared";

type Badge = { title: string; subtitle: string; progress: number; value: string };

export default function AchievementsPage() {
  const daily = useDailyStudy();
  const { days } = useStudyTime();
  const courses = useHomeData();
  const completions = useCourseCompletions(courses.data ?? []);
  const started = daily.streak > 0 || Object.values(days ?? {}).some((seconds) => seconds > 0) || completions.some(({ completed }) => completed > 0);
  const n5 = completions.find(({ course }) => courseLevel(course) === "N5");
  const n5Progress = n5?.total ? n5.completed / n5.total : 0;
  const levelsDone = new Set(completions.flatMap(({ course, total, completed }) => {
    const level = courseLevel(course);
    return level && total > 0 && completed === total ? [level] : [];
  })).size;

  const badges: Badge[] = [
    { title: "Bắt đầu hành trình", subtitle: "Học buổi đầu tiên", progress: Number(started), value: started ? "1 / 1" : "0 / 1" },
    { title: "Học đều đặn", subtitle: "Học liên tiếp 7 ngày", progress: daily.streak / 7, value: `${Math.min(daily.streak, 7)} / 7` },
    { title: "Thói quen tốt", subtitle: "Học liên tiếp 30 ngày", progress: daily.streak / 30, value: `${Math.min(daily.streak, 30)} / 30` },
    { title: "Chinh phục N5", subtitle: "Hoàn thành khóa N5", progress: n5Progress, value: `${Math.round(n5Progress * 100)}%` },
    { title: "Học giả Nhật ngữ", subtitle: "Hoàn thành 3 cấp độ", progress: levelsDone / 3, value: `${levelsDone} / 3` },
  ];
  const earned = badges.filter((badge) => badge.progress >= 1).length;

  return (
    <SubPage title="Thành tích" subtitle={`Đã đạt ${earned} / ${badges.length} huy hiệu.`}>
      <Panel className="divide-y divide-[var(--app-border)] p-0">
        {badges.map((badge) => {
          const done = badge.progress >= 1;
          return (
            <div key={badge.title} className="flex items-center gap-4 px-5 py-4">
              <span className={done
                ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-white"
                : "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-slate-300 dark:border-white/20"}>
                {done ? <CheckRoundedIcon fontSize="small" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[15px] font-medium text-slate-900 dark:text-white">{badge.title}</span>
                  <span className="shrink-0 text-[13px] text-slate-500 dark:text-neutral-400">{done ? "Đã đạt" : badge.value}</span>
                </div>
                <p className="text-[13px] text-slate-500 dark:text-neutral-400">{badge.subtitle}</p>
                {!done ? <Bar value={badge.progress} className="mt-2" /> : null}
              </div>
            </div>
          );
        })}
      </Panel>
    </SubPage>
  );
}
