import type { SectionType } from "@/features/web/courses/course-tree";

export const SECTION_ORDER: SectionType[] = ["VOCABULARY", "GRAMMAR", "KANJI", "READING", "LISTENING"];

export const SECTION_META: Record<SectionType, { title: string }> = {
  VOCABULARY: { title: "Từ vựng" },
  GRAMMAR: { title: "Ngữ pháp" },
  KANJI: { title: "Hán tự" },
  READING: { title: "Đọc hiểu" },
  LISTENING: { title: "Nghe hiểu" },
};
