/** One flashcard, whether it comes from a course or from a learner's own word set. */
export type DeckWord = {
  id: string;
  term: string;
  reading: string;
  meaning: string;
  example?: string;
  exampleMeaning?: string;
};

/** Page numbers to offer around `current` (0-based), with `null` marking a gap. Always at most 7 slots. */
export function pageSlots(current: number, total: number): (number | null)[] {
  const all = Array.from({ length: total }, (_, index) => index);
  if (total <= 7) return all;
  if (current <= 3) return [...all.slice(0, 5), null, total - 1];
  if (current >= total - 4) return [0, null, ...all.slice(total - 5)];
  return [0, null, current - 1, current, current + 1, null, total - 1];
}

/** `0 … count-1` in random order. `random` returns a number in [0, 1). */
export function shuffledOrder(count: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length: count }, (_, index) => index);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
