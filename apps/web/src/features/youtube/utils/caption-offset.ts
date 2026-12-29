import { z } from 'zod';

import type { TimedLine } from '@/features/youtube/utils/youtube';

/**
 * Some videos open with an intro that their captions were never timed for, so every line shows up earlier than
 * it is spoken, by the same amount. The offset is how many seconds later the captions should appear:
 * positive when they show too early, negative when too late.
 */
export const MAX_OFFSET = 300;
export const OFFSET_STEP = 0.5;
export const MAX_STORED = 200;
// The learner presses a little after the speech begins.
const REACTION_SECONDS = 0.3;

const tenths = (value: number) => Math.round(value * 10) / 10;

export const clampOffset = (value: number) => (Number.isFinite(value) ? tenths(Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, value))) : 0);

/** The lines moved by `offset` seconds, never before 0. Returns the same array when there is nothing to move. */
export function shiftLines<T extends TimedLine>(lines: T[], offset: number): T[] {
  if (!offset) return lines;
  return lines.map((line) => ({ ...line, start: Math.max(0, line.start + offset), end: Math.max(0, line.end + offset) }));
}

/** The offset that puts `firstStart`, the start of the first caption line, where speech began at `time`. */
export const offsetForSpeechAt = (time: number, firstStart: number) => clampOffset(time - REACTION_SECONDS - firstStart);

export const formatOffset = (offset: number) => `${offset > 0 ? '+' : ''}${offset.toFixed(1).replace('.', ',')} s`;

const storedSchema = z.record(z.string().regex(/^[A-Za-z0-9_-]{11}$/), z.number());

/** The stored offsets by video id. Unreadable data or entries are dropped. */
export function parseOffsets(raw: string): Record<string, number> {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return {}; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const result: Record<string, number> = {};
  for (const [videoId, value] of Object.entries(data)) {
    const parsed = storedSchema.safeParse({ [videoId]: value });
    // A stored 0 is kept: it is how the learner switches off a correction the app made.
    if (parsed.success) result[videoId] = clampOffset(parsed.data[videoId]);
  }
  return Object.fromEntries(Object.entries(result).slice(-MAX_STORED));
}

/**
 * `stored` with the offset of one video replaced. An offset equal to `auto`, what the app applies by itself,
 * needs no entry, so the entry is removed.
 */
export function withOffset(stored: Record<string, number>, videoId: string, offset: number, auto = 0): Record<string, number> {
  const { [videoId]: _old, ...rest } = stored;
  const value = clampOffset(offset);
  return Object.fromEntries(Object.entries(value === auto ? rest : { ...rest, [videoId]: value }).slice(-MAX_STORED));
}
