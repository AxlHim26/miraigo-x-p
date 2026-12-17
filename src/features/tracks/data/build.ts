import type { Item, Lesson, Unit } from '@/features/tracks/data/types';

type Word = [term: string, reading: string, romaji: string, meaning: string, example: string, exampleVi: string, blank: string, note?: string];
type Pattern = [term: string, meaning: string, example: string, exampleVi: string, blank: string, wrong: string[], note?: string];

/** Compact builders for the course files: each lesson is a list of tuples instead of repeated object literals. */
export function unit(id: string, title: string, focus: string, words: Word[], patterns: Pattern[]): Unit {
  const vocab: Item[] = words.map(([term, reading, romaji, meaning, example, exampleVi, blank, note], index) =>
    ({ id: `${id}-v${index + 1}`, term, reading, romaji, meaning, example, exampleVi, blank, ...(note ? { note } : {}) }));
  const grammar: Item[] = patterns.map(([term, meaning, example, exampleVi, blank, wrong, note], index) =>
    ({ id: `${id}-g${index + 1}`, term, reading: '', romaji: '', meaning, example, exampleVi, blank, wrong, ...(note ? { note } : {}) }));
  const number = id.replace(/\D/g, '');
  const lessons: Lesson[] = [
    { id: `${id}-vocab`, kind: 'vocab', title: `Từ vựng · Bài ${number}`, items: vocab },
    { id: `${id}-grammar`, kind: 'grammar', title: `Ngữ pháp · Bài ${number}`, items: grammar },
    { id: `${id}-test`, kind: 'test', title: `Kiểm tra · Bài ${number}`, items: [] },
  ];
  return { id, title, focus, lessons };
}
