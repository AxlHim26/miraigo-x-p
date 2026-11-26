import type { TextPart } from '@/features/youtube/utils/highlight';

/** One word of the large subtitle: its text split into furigana parts, then the punctuation that follows it. */
export type Word = { parts: TextPart[]; trailing: TextPart[] };

type Token = { surface: string; furigana?: TextPart[] | null };

const PUNCTUATION = /^[、。！？!?,.…・「」『』（）()【】〜~\s]+$/;

const OPENING = /^[「『（(【]/;

/** Punctuation stays with the word before it, so a line never starts with 、 or 。 */
export function toWords(tokens: readonly Token[]): Word[] {
  const words: Word[] = [];
  for (const token of tokens) {
    const parts = token.furigana ?? [{ text: token.surface, reading: null }];
    if (!PUNCTUATION.test(token.surface)) {
      words.push({ parts, trailing: [] });
      continue;
    }
    const previous = words.at(-1);
    if (previous && !OPENING.test(token.surface)) previous.trailing.push(...parts);
    else words.push({ parts: [], trailing: parts });
  }
  return words;
}

/** Indexes of the lines whose Japanese text or translation contains `query`. */
export function searchLines(
  lines: readonly { text: string; translation?: string | null }[],
  query: string,
): number[] {
  const needle = query.trim().normalize('NFC').toLowerCase();
  return lines.flatMap((line, index) =>
    !needle || `${line.text}\n${line.translation ?? ''}`.normalize('NFC').toLowerCase().includes(needle) ? [index] : []);
}

/** A–B repeat: nothing, only A chosen, or looping from line `from` to line `to`. */
export type Loop = { from: number; to: number | null } | null;

/** What pressing the AB button does while `current` is the line on screen. */
export function nextLoop(loop: Loop, current: number): Loop {
  if (!loop) return { from: current, to: null };
  if (loop.to === null) return { from: Math.min(loop.from, current), to: Math.max(loop.from, current) };
  return null;
}
