"use client";

import * as React from "react";

import { useLogout } from "@/features/auth/hooks/use-logout";
import WebLink from "@/features/web/components/web-link";
import { courseCover } from "@/features/web/courses/course-cover";
import { courseLevel } from "@/features/web/courses/course-flow";
import type { CourseTree } from "@/features/web/courses/course-tree";
import { getCoursePath, getLessonCountByCourse } from "@/features/web/courses/course-tree-selectors";
import { useCourseTreeData } from "@/features/web/courses/use-course-tree-data";

function CourseCard({ course, lessons }: { course: CourseTree; lessons: number }) {
  const level = courseLevel(course);
  return (
    <li>
      <WebLink
        href={getCoursePath(course.id)}
        className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[0_6px_20px_-12px_rgba(60,30,30,0.25)] transition duration-300 hover:-translate-y-1.5 hover:border-[var(--brand-border)] hover:shadow-[0_22px_40px_-18px_rgba(140,50,55,0.4)]"
      >
        <span className="relative block aspect-[16/9] overflow-hidden bg-[var(--app-surface-2)]">
          <img src={courseCover(course)} alt="" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]" />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
          {level ? (
            <span className="absolute left-5 top-5 rounded-lg bg-[var(--brand)] px-3 py-1 text-[18px] font-bold text-white shadow-sm">{level}</span>
          ) : null}
        </span>
        <span className="flex flex-1 flex-col px-6 pb-6 pt-5">
          <span className="block border-l-[3px] border-[var(--brand)] pl-3 text-[19px] font-bold leading-snug text-slate-950 transition-colors group-hover:text-[var(--brand-deep)] dark:text-white">
            {course.name}
          </span>
          {course.description ? <span className="mt-2.5 line-clamp-2 block text-[14px] leading-relaxed text-slate-500 dark:text-neutral-400">{course.description}</span> : null}
          <span className="mt-auto flex items-center gap-4 border-t border-[var(--app-border)] pt-4 text-[14px] text-slate-600 dark:text-neutral-300">
            <span className="inline-flex items-center gap-1.5">
              <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="2.5" y="4" width="15" height="12" rx="2.5" />
                <path d="M8.5 7.5v5l4-2.5-4-2.5Z" fill="currentColor" stroke="none" />
              </svg>
              {course.chapters.length} bài
            </span>
            <span aria-hidden className="h-4 w-px bg-[var(--app-border)]" />
            <span className="inline-flex items-center gap-1.5">
              <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
                <path d="M6.5 3.5v13M13.5 3.5v13M2.5 10h4M13.5 10h4" />
              </svg>
              {lessons} video
            </span>
            <span className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 font-semibold text-white transition group-hover:bg-[var(--brand-deep)]">
              Vào học
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </span>
          </span>
        </span>
      </WebLink>
    </li>
  );
}

export default function CourseListPage() {
  const { courses, isMock, isLoading, isError, unauthorized } = useCourseTreeData();
  const { handleLogout: handleReauth } = useLogout();
  const lessonCount = React.useMemo(() => getLessonCountByCourse(courses), [courses]);

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1200px] flex-col pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Khóa học</h1>
        </div>
        {isMock ? <span className="text-[12px] font-semibold text-[#B7791F]">Dữ liệu mẫu</span> : null}
      </div>

      {isError ? (
        <p role="alert" className="py-8 text-[15px] text-slate-600 dark:text-neutral-300">
          {unauthorized ? "Phiên đăng nhập đã hết hạn. " : "Không tải được khóa học. Vui lòng thử lại sau. "}
          {unauthorized ? (
            <button type="button" onClick={handleReauth} className="font-semibold text-[var(--brand-deep)] hover:underline">
              Đăng nhập lại
            </button>
          ) : null}
        </p>
      ) : isLoading ? null : courses.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[var(--app-border)] px-6 py-16 text-center">
          <p className="text-[17px] font-semibold text-slate-900 dark:text-white">Chưa có khóa học nào</p>
          <p className="max-w-[420px] text-[14px] leading-relaxed text-slate-500 dark:text-neutral-400">
            Khóa học sẽ hiện ở đây khi được thêm trong trang quản trị. Trong lúc chờ, bạn có thể học ngữ pháp, từ vựng hoặc luyện thi JLPT.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {[
              { href: "/grammar", label: "Ngữ pháp" },
              { href: "/vocabulary", label: "Từ vựng" },
              { href: "/practice/jlpt", label: "Luyện thi JLPT" },
            ].map((link) => (
              <WebLink key={link.href} href={link.href}
                className="inline-flex h-10 items-center rounded-lg border border-[var(--app-border)] px-4 text-[14px] font-semibold text-slate-700 transition hover:border-[var(--brand-border)] hover:text-[var(--brand-deep)] dark:text-neutral-200">
                {link.label}
              </WebLink>
            ))}
          </div>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} lessons={lessonCount.get(course.id) ?? 0} />
          ))}
        </ul>
      )}
    </div>
  );
}
