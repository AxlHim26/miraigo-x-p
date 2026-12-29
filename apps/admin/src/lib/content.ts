import type { Course, CourseSectionType } from "./types";

export const sectionLabels = {
  VOCABULARY: "Từ vựng", GRAMMAR: "Ngữ pháp", KANJI: "Hán tự", READING: "Đọc hiểu", LISTENING: "Nghe hiểu"
} satisfies Record<CourseSectionType, string>;
export const sectionTypes = Object.keys(sectionLabels) as CourseSectionType[];
export const levels = { N5: "N5", N4: "N4", N3: "N3", N2: "N2", N1: "N1" };
export const roles = { USER: "Học viên", LECTURER: "Giảng viên", ADMIN: "Quản trị viên" };

export const chapterPath = (course: number, chapter: number) => "/courses/" + course + "/chapters/" + chapter;
export const sectionPath = (course: number, chapter: number, section: number) => chapterPath(course, chapter) + "/sections/" + section;

export function catalog(courses: Course[]) {
  const chapters = courses.flatMap(course => course.chapters.map(chapter => ({ course, chapter })));
  const sections = chapters.flatMap(({ course, chapter }) => chapter.sections.map(section =>
    ({ course, chapter, section, href: sectionPath(course.id, chapter.id, section.id) })));
  const lessons = sections.flatMap(row => row.section.lessons.map(lesson => ({ ...row, lesson })));
  return { chapters, sections, lessons };
}

export function matches(search: string, ...fields: (string | undefined | null)[]) {
  const normalize = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d");
  return normalize(fields.join(" ")).includes(normalize(search.trim()));
}

// Match the mobile player's URL check. A bare video ID cannot be opened on mobile.
export function mediaUrl(raw?: string | null) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
