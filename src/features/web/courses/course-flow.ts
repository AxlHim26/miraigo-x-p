import type { CourseChapter, CourseLesson, CourseSection, CourseTree } from "@/features/web/courses/course-tree";
import { SECTION_ORDER } from "@/features/web/courses/course-tree-ui";

export const courseLevel = (course: Pick<CourseTree, "name">) => course.name.match(/N[1-5]/)?.[0] ?? null;

/** Chapter titles often already start with "Bài 3." — the number is shown on its own. */
export const chapterName = (chapter: Pick<CourseChapter, "title">) => chapter.title.replace(/^Bài\s*\d+\s*[.:·-]\s*/i, "");

const byOrder = <T>(order: (item: T) => number | null) => (a: T, b: T) => (order(a) ?? 1e9) - (order(b) ?? 1e9);

export const orderedChapters = (course: CourseTree) => [...course.chapters].sort(byOrder((chapter) => chapter.chapterOrder));

export const orderedSections = (chapter: CourseChapter): CourseSection[] =>
  [...chapter.sections]
    .sort((a, b) => SECTION_ORDER.indexOf(a.type) - SECTION_ORDER.indexOf(b.type))
    .map((section) => ({ ...section, lessons: [...section.lessons].sort(byOrder((lesson) => lesson.lessonOrder)) }))
    .filter((section) => section.lessons.length > 0);

export const chapterLessonCount = (chapter: CourseChapter) => chapter.sections.reduce((sum, section) => sum + section.lessons.length, 0);

export type FlatLesson = { lesson: CourseLesson; section: CourseSection; chapter: CourseChapter; chapterIndex: number };

/** Every lesson of the course in study order: chapter, then section, then lesson. */
export const flatLessons = (course: CourseTree): FlatLesson[] =>
  orderedChapters(course).flatMap((chapter, chapterIndex) =>
    orderedSections(chapter).flatMap((section) => section.lessons.map((lesson) => ({ lesson, section, chapter, chapterIndex }))),
  );
