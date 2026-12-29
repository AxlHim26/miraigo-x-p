/** Courses with their lesson content packaged in the app. */

/** One thing to learn: a word, or a grammar pattern. */
export type Item = {
  id: string;
  /** The word, or the pattern such as `AはBです`. */
  term: string;
  /** Kana reading of a word; empty for grammar patterns. */
  reading: string;
  romaji: string;
  meaning: string;
  example: string;
  exampleVi: string;
  /** The part of `example` that a fill-in exercise hides; it occurs in the example exactly once. */
  blank: string;
  /** Wrong choices for the fill-in exercise. Without them, other items of the lesson are offered. */
  wrong?: string[];
  note?: string;
};

export type LessonKind = 'vocab' | 'grammar' | 'test';
export type Lesson = { id: string; kind: LessonKind; title: string; items: Item[] };
export type Unit = { id: string; title: string; focus: string; lessons: Lesson[] };
export type Track = {
  id: string;
  level: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  title: string;
  description: string;
  tags: string[];
  units: Unit[];
};
