"use client";

import * as React from "react";

import { useLogout } from "@/features/auth/hooks/use-logout";
import { useRememberLesson } from "@/features/courses/hooks/use-resume-lesson";
import WebLink from "@/features/web/components/web-link";
import { BackLink } from "@/features/web/components/back-link";
import { flatLessons, type FlatLesson } from "@/features/web/courses/course-flow";
import { findCourseById, getChapterPath, getLessonPath, parsePositiveInt } from "@/features/web/courses/course-tree-selectors";
import { SECTION_META } from "@/features/web/courses/course-tree-ui";
import { LessonPdf, LessonVideo } from "@/features/web/courses/lesson-content";
import { useCourseTreeData } from "@/features/web/courses/use-course-tree-data";
import { useLayoutStore } from "@/features/web/layout/layout-store";
import { cn } from "@/features/web/styles/cn";

type Props = { courseId: string; chapterId: string; sectionType: string; lessonId: string };

const pathOf = (courseId: number, entry: FlatLesson) => getLessonPath(courseId, entry.chapter.id, entry.section.type, entry.lesson.id);

export default function CourseLessonViewerPage({ courseId, lessonId }: Props) {
  const setImmersiveMode = useLayoutStore((state) => state.setImmersiveMode);
  React.useEffect(() => {
    setImmersiveMode(true);
    return () => setImmersiveMode(false);
  }, [setImmersiveMode]);

  const { courses, isLoading, isError, unauthorized } = useCourseTreeData();
  const { handleLogout } = useLogout();
  const course = findCourseById(courses, parsePositiveInt(courseId));
  const lessons = course ? flatLessons(course) : [];
  const position = lessons.findIndex((entry) => entry.lesson.id === parsePositiveInt(lessonId));
  const current = position >= 0 ? lessons[position]! : null;
  const prev = position > 0 ? lessons[position - 1]! : null;
  const next = position >= 0 && position < lessons.length - 1 ? lessons[position + 1]! : null;
  const [showPdf, setShowPdf] = React.useState(false);

  useRememberLesson(course?.id ?? null, current?.lesson.id, current?.lesson.title);


  if (isLoading) return <p className="mg-reset px-8 py-10 text-[14px] text-slate-400">Đang tải bài học…</p>;
  if (unauthorized || isError || !course || !current) {
    return (
      <div className="mg-reset px-8 py-10 text-[14px] text-slate-600 dark:text-neutral-300">
        {unauthorized ? (
          <>
            Phiên đăng nhập đã hết hạn.{" "}
            <button type="button" onClick={handleLogout} className="font-semibold text-[var(--brand-deep)] underline">
              Đăng nhập lại
            </button>
          </>
        ) : (
          <>
            {isError ? "Không tải được bài học." : "Không tìm thấy bài học này."}{" "}
            <WebLink href={course ? `/courses/${course.id}` : "/courses"} className="font-semibold text-[var(--brand-deep)] underline">
              {course ? "Về khóa học" : "Về danh sách khóa học"}
            </WebLink>
          </>
        )}
      </div>
    );
  }

  const { chapter, section, lesson } = current;

  return (
    <div className="mg-reset mx-auto w-full max-w-[1320px] px-2 pb-16 pt-2">
      <BackLink href={getChapterPath(course.id, chapter.id)} label={SECTION_META[section.type].title} />

      <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <main className="min-w-0">
          <h1 className="mb-4 text-[22px] font-bold tracking-tight text-slate-950 dark:text-white">{lesson.title}</h1>
          <LessonVideo lesson={lesson} />

          <div className="mt-4 flex items-center gap-2">
            {prev ? (
              <WebLink href={pathOf(course.id, prev)} className="rounded-lg px-3 py-2 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white">
                ← Bài trước
              </WebLink>
            ) : null}
            {lesson.pdfUrl ? (
              <button
                type="button"
                onClick={() => setShowPdf((value) => !value)}
                aria-expanded={showPdf}
                className="rounded-lg px-3 py-2 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white"
              >
                {showPdf ? "Ẩn tài liệu" : "Tài liệu PDF"}
              </button>
            ) : null}
            {next ? (
              <WebLink href={pathOf(course.id, next)} className="ml-auto rounded-lg px-3 py-2 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white">
                Bài tiếp →
              </WebLink>
            ) : null}
          </div>

          {showPdf ? (
            <div className="mt-4">
              <LessonPdf lesson={lesson} />
            </div>
          ) : null}
        </main>

        <aside className="min-w-0">
          <h2 className="text-[14px] font-semibold text-slate-950 dark:text-white">Danh sách bài học</h2>
          <ol className="mt-2">
            {section.lessons.map((entry) => {
              const active = entry.id === lesson.id;
              return (
                <li key={entry.id}>
                  <WebLink
                    href={getLessonPath(course.id, chapter.id, section.type, entry.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block truncate rounded-md px-3 py-2 text-[14px] transition",
                      active
                        ? "bg-[var(--app-surface-2)] font-semibold text-slate-950 dark:text-white"
                        : "text-slate-600 hover:text-slate-950 dark:text-neutral-300 dark:hover:text-white",
                    )}
                  >
                    {entry.title}
                  </WebLink>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
