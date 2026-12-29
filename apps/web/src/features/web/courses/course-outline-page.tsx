"use client";

import * as React from "react";

import { useLogout } from "@/features/auth/hooks/use-logout";
import { useResumeLesson } from "@/features/courses/hooks/use-resume-lesson";
import WebLink from "@/features/web/components/web-link";
import { BackLink } from "@/features/web/components/back-link";
import { chapterLessonCount, chapterName, courseLevel, flatLessons, orderedChapters, orderedSections } from "@/features/web/courses/course-flow";
import { courseCover } from "@/features/web/courses/course-cover";
import type { CourseChapter, CourseTree } from "@/features/web/courses/course-tree";
import { findCourseById, getLessonPath, parsePositiveInt } from "@/features/web/courses/course-tree-selectors";
import { useCourseTreeData } from "@/features/web/courses/use-course-tree-data";
import { cn } from "@/features/web/styles/cn";

/** "Từ vựng 1: Chào hỏi và giới thiệu" inside the chapter "Chào hỏi và giới thiệu" reads as "Từ vựng 1". */
const shortTitle = (title: string, chapter: CourseChapter) => {
  const name = chapterName(chapter);
  return title.endsWith(`: ${name}`) ? title.slice(0, -(name.length + 2)) : title;
};

type Props = { courseId: string; chapterId?: string; sectionType?: string };

function ChapterBlock({
  course,
  chapter,
  index,
  open,
  onToggle,
  focus,
  currentLessonId,
}: {
  course: CourseTree;
  chapter: CourseChapter;
  index: number;
  open: boolean;
  onToggle: () => void;
  focus: boolean;
  currentLessonId: number | null;
}) {
  const ref = React.useRef<HTMLLIElement>(null);
  const lessons = orderedSections(chapter).flatMap((section) => section.lessons.map((lesson) => ({ lesson, section })));

  React.useEffect(() => {
    if (focus) ref.current?.scrollIntoView({ block: "start" });
  }, [focus]);

  return (
    <li ref={ref} className={cn("scroll-mt-6 overflow-hidden rounded-2xl border bg-[var(--app-surface)] transition", open ? "border-[var(--brand-border)]" : "border-[var(--app-border)]")}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn("flex w-full items-center gap-5 px-6 py-4 text-left transition", open ? "bg-[color-mix(in_srgb,var(--brand-soft)_70%,transparent)]" : "hover:bg-[var(--app-surface-2)]")}
      >
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[16px] font-bold tabular-nums",
            open ? "bg-[var(--brand)] text-white" : "bg-[var(--brand-soft)] text-[var(--brand-deep)]",
          )}
        >
          {index + 1}
        </span>
        <span className="min-w-0 flex-1 truncate text-[18px] font-semibold text-slate-950 dark:text-white">
          Bài {index + 1}. {chapterName(chapter)}
        </span>
        <span className="shrink-0 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[13px] font-medium text-[var(--brand-deep)]">{chapterLessonCount(chapter)} video</span>
        <svg aria-hidden viewBox="0 0 20 20" className={cn("h-5 w-5 shrink-0 text-slate-500 transition", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        lessons.length ? (
          <ol className="px-6 pb-3 pt-1 md:pl-[76px]">
            {lessons.map(({ lesson, section }, n) => {
              const current = lesson.id === currentLessonId;
              return (
                <li key={lesson.id} className="border-b border-[var(--app-border)] last:border-b-0">
                  <WebLink
                    href={getLessonPath(course.id, chapter.id, section.type, lesson.id)}
                    className="group flex items-center gap-4 py-3 text-[15px] transition"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition",
                        current ? "bg-[var(--brand)] text-white" : "bg-[var(--brand-soft)] text-[var(--brand-deep)] group-hover:bg-[var(--brand)] group-hover:text-white",
                      )}
                    >
                      <svg viewBox="0 0 20 20" className="ml-0.5 h-3.5 w-3.5" fill="currentColor">
                        <path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" />
                      </svg>
                    </span>
                    <span className={cn("min-w-0 flex-1 truncate", current ? "font-semibold text-[var(--brand-deep)]" : "text-slate-800 group-hover:text-[var(--brand-deep)] dark:text-neutral-200")}>
                      {index + 1}.{n + 1} {shortTitle(lesson.title, chapter)}
                    </span>
                    {current ? <span className="shrink-0 text-[13px] font-semibold text-[var(--brand-deep)]">Đang học</span> : null}
                  </WebLink>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="px-6 py-4 text-[14px] text-slate-400 md:pl-[76px]">Bài này chưa có video.</p>
        )
      ) : null}
    </li>
  );
}

function Outline({ course, chapterId }: { course: CourseTree; chapterId: number | null }) {
  const chapters = orderedChapters(course);
  const lessons = flatLessons(course);
  const resume = useResumeLesson();
  const resumeEntry = resume?.courseId === course.id ? lessons.find((entry) => entry.lesson.id === resume.lessonId) ?? null : null;

  const initialOpen = chapterId ?? resumeEntry?.chapter.id ?? chapters[0]?.id ?? null;
  const [open, setOpen] = React.useState<Set<number>>(() => new Set(initialOpen ? [initialOpen] : []));
  const toggle = (id: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const level = courseLevel(course);
  const start = resumeEntry ?? lessons[0] ?? null;

  return (
    <>
      <BackLink href="/courses" label="Khóa học" />
      <div className="mt-6 flex flex-wrap items-center gap-6 border-b border-[var(--app-border)] pb-8">
        <img src={courseCover(course)} alt="" className="h-[140px] w-[160px] shrink-0 rounded-2xl object-cover" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-slate-950 dark:text-white">{course.name}</h1>
          {course.description ? <p className="mt-2 max-w-[640px] text-[15px] text-slate-500 dark:text-neutral-400">{course.description}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2 text-[14px] font-medium text-[var(--brand-deep)]">
            {level ? <span className="rounded-full bg-[var(--brand-soft)] px-3.5 py-1.5">{level}</span> : null}
            <span className="rounded-full bg-[var(--brand-soft)] px-3.5 py-1.5">{chapters.length} bài</span>
            <span className="rounded-full bg-[var(--brand-soft)] px-3.5 py-1.5">{lessons.length} video</span>
          </div>
        </div>
        {start ? (
          <WebLink
            href={getLessonPath(course.id, start.chapter.id, start.section.type, start.lesson.id)}
            className="inline-flex h-12 shrink-0 items-center gap-2.5 rounded-xl bg-[var(--brand)] px-6 text-[15px] font-semibold text-white transition hover:bg-[var(--brand-deep)]"
          >
            <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
              <path d="M6 4.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 6 4.5Z" />
            </svg>
            {resumeEntry ? "Tiếp tục học" : "Bắt đầu học"}
          </WebLink>
        ) : null}
      </div>

      <ul className="mt-8 flex flex-col gap-3">
        {chapters.map((chapter, index) => (
          <ChapterBlock
            key={chapter.id}
            course={course}
            chapter={chapter}
            index={index}
            open={open.has(chapter.id)}
            onToggle={() => toggle(chapter.id)}
            focus={chapter.id === chapterId}
            currentLessonId={resumeEntry?.lesson.id ?? null}
          />
        ))}
      </ul>
      {chapters.length === 0 ? <p className="py-8 text-[14px] text-slate-400">Khóa học chưa có chương nào.</p> : null}
    </>
  );
}

/** Course page: the whole syllabus on one page. Chapter and section links open it at that chapter. */
export default function CourseOutlinePage({ courseId, chapterId }: Props) {
  const { courses, isLoading, isError, unauthorized } = useCourseTreeData();
  const { handleLogout } = useLogout();
  const course = findCourseById(courses, parsePositiveInt(courseId));
  const focusChapter = chapterId ? parsePositiveInt(chapterId) : null;

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1200px] flex-col pb-16">
      {isLoading ? (
        <p className="py-10 text-[14px] text-slate-400">Đang tải khóa học…</p>
      ) : unauthorized ? (
        <p className="py-10 text-[14px] text-slate-600 dark:text-neutral-300">
          Phiên đăng nhập đã hết hạn.{" "}
          <button type="button" onClick={handleLogout} className="font-semibold text-[var(--brand-deep)] underline">
            Đăng nhập lại
          </button>
        </p>
      ) : isError ? (
        <p role="alert" className="py-10 text-[14px] text-[#B23A3A]">
          Không tải được khóa học.
        </p>
      ) : !course ? (
        <p className="py-10 text-[14px] text-slate-600 dark:text-neutral-300">
          Không tìm thấy khóa học này.{" "}
          <WebLink href="/courses" className="font-semibold text-[var(--brand-deep)] underline">
            Về danh sách khóa học
          </WebLink>
        </p>
      ) : (
        <Outline key={`${course.id}-${focusChapter}`} course={course} chapterId={focusChapter} />
      )}
    </div>
  );
}
