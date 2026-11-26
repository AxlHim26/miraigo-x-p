import { z } from 'zod';

/** How far the learner got in one video. */
export const watchEntrySchema = z.object({
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  channelId: z.string().regex(/^UC[A-Za-z0-9_-]{22}$/).optional(),
  title: z.string().min(1).max(300),
  /** Seconds. */
  position: z.number().nonnegative(),
  duration: z.number().positive(),
  /** Milliseconds since the epoch. */
  updatedAt: z.number().nonnegative(),
});
export type WatchEntry = z.infer<typeof watchEntrySchema>;

export const MAX_ENTRIES = 50;
// A video stopped this close to its end counts as finished; one barely started is not worth resuming.
const END_SECONDS = 10;
const START_SECONDS = 5;

/** The stored list, newest first. Unreadable data or entries are dropped. */
export function parseWatchList(raw: string): WatchEntry[] {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(data)) return [];
  return data
    .flatMap((item) => {
      const parsed = watchEntrySchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    })
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_ENTRIES);
}

/** Puts `entry` first, replacing what was stored for that video. */
export const upsertWatch = (list: readonly WatchEntry[], entry: WatchEntry): WatchEntry[] =>
  [entry, ...list.filter((item) => item.videoId !== entry.videoId)].slice(0, MAX_ENTRIES);

export const isFinished = (entry: WatchEntry) => entry.duration - entry.position <= END_SECONDS;

/** Whole percent watched; 100 only when finished. */
export const watchPercent = (entry: WatchEntry) =>
  isFinished(entry) ? 100 : Math.min(99, Math.round((entry.position / entry.duration) * 100));

/** Where to offer to continue from, or null when starting over is the only sensible choice. */
export const resumePoint = (entry: WatchEntry | undefined): number | null =>
  entry && entry.position >= START_SECONDS && !isFinished(entry) ? entry.position : null;

export function timeAgo(then: number, now: number): string {
  const minutes = Math.floor((now - then) / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months} tháng trước` : `${Math.floor(days / 365) || 1} năm trước`;
}
