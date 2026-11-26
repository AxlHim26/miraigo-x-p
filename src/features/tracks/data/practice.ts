/** Questions and answer checking for the practice modes. */
import type { Item, LessonKind, Unit } from '@/features/tracks/data/types';

export const practiceModes = {
  meaning: { title: 'Chọn nghĩa đúng', hint: 'Chọn nghĩa đúng cho mỗi mục' },
  listen: { title: 'Nghe & chép', hint: 'Nghe rồi gõ lại từ vừa nghe' },
  type: { title: 'Gõ từ', hint: 'Nhìn nghĩa, viết lại từ' },
  fill: { title: 'Điền vào câu', hint: 'Hoàn thành câu ví dụ' },
  speak: { title: 'Luyện phát âm', hint: 'Đọc to và được chấm điểm' },
} as const;
export type Mode = keyof typeof practiceModes;

export const PASS_SCORE = 70;
export const TEST_PASS_PERCENT = 80;
const TEST_LENGTH = 10;

/** Grammar patterns cannot be typed from their meaning or recognised by ear, so they have fewer modes. */
export const modesFor = (kind: LessonKind): Mode[] =>
  kind === 'vocab' ? ['meaning', 'listen', 'type', 'fill', 'speak'] : kind === 'grammar' ? ['meaning', 'fill', 'speak'] : [];

export type Question = { item: Item; mode: Mode; options: string[]; answer: string };

function shuffle<T>(values: readonly T[], random: () => number): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Up to three wrong choices plus the right one, in random order. */
function choices(answer: string, others: readonly string[], random: () => number): string[] {
  const wrong = shuffle([...new Set(others)].filter((value) => value !== answer), random).slice(0, 3);
  return shuffle([answer, ...wrong], random);
}

export function question(item: Item, mode: Mode, pool: readonly Item[], random: () => number = Math.random): Question {
  if (mode === 'meaning') {
    return { item, mode, answer: item.meaning, options: choices(item.meaning, pool.map((other) => other.meaning), random) };
  }
  if (mode === 'fill') {
    return { item, mode, answer: item.blank, options: choices(item.blank, item.wrong ?? pool.map((other) => other.blank), random) };
  }
  return { item, mode, answer: item.term, options: [] };
}

export const questions = (items: readonly Item[], mode: Mode, random: () => number = Math.random) =>
  items.map((item) => question(item, mode, items, random));

/** A unit's test: meanings of its words and gaps in its grammar sentences, mixed. */
export function testQuestions(unit: Unit, random: () => number = Math.random): Question[] {
  const words = unit.lessons.find((lesson) => lesson.kind === 'vocab')?.items ?? [];
  const grammar = unit.lessons.find((lesson) => lesson.kind === 'grammar')?.items ?? [];
  const chosen = shuffle(words, random).slice(0, TEST_LENGTH - grammar.length);
  return shuffle([
    ...chosen.map((item) => question(item, 'meaning', words, random)),
    ...grammar.map((item) => question(item, 'fill', grammar, random)),
  ], random);
}

/** The example sentence with the answer replaced by a gap. */
export const gapSentence = (item: Item) => item.example.replace(item.blank, '＿＿');

// Spacing, punctuation and letter case do not matter when typing an answer.
const normalise = (value: string) =>
  value.normalize('NFKC').toLowerCase().replace(/[\s、。,.!?！？・~〜'’-]/g, '');

/** A typed word is right as written, in kana, or in romaji (so no Japanese keyboard is needed). */
export const isTypedCorrect = (item: Item, input: string) => {
  const typed = normalise(input);
  return !!typed && [item.term, item.reading, item.romaji].some((accepted) => accepted && normalise(accepted) === typed);
};
