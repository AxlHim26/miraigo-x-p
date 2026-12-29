/** What the learner has done in the packaged courses. */
import { z } from 'zod';

import type { Mode } from '@/features/tracks/data/practice';
import type { Lesson } from '@/features/tracks/data/types';

const lessonProgress = z.object({
  completedAt: z.number().optional(),
  lastStudiedAt: z.number(),
  /** Item ids answered correctly, per practice mode. */
  passed: z.record(z.string(), z.array(z.string())),
});
export const trackProgressSchema = z.record(z.string(), lessonProgress);
export type TrackProgress = z.infer<typeof trackProgressSchema>;

export const parseTrackProgress = (raw: string): TrackProgress => {
  try {
    const parsed = trackProgressSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
};

// Lesson ids repeat between courses, so progress is stored under both.
export const progressKey = (trackId: string, lessonId: string) => `${trackId}/${lessonId}`;

const touch = (progress: TrackProgress, key: string, now: number) =>
  progress[key] ? { ...progress[key], lastStudiedAt: now } : { lastStudiedAt: now, passed: {} };

export function markPassed(progress: TrackProgress, key: string, mode: Mode, itemId: string, now: number): TrackProgress {
  const lesson = touch(progress, key, now);
  const done = lesson.passed[mode] ?? [];
  return {
    ...progress,
    [key]: { ...lesson, passed: { ...lesson.passed, [mode]: done.includes(itemId) ? done : [...done, itemId] } },
  };
}

export const markCompleted = (progress: TrackProgress, key: string, now: number): TrackProgress => {
  const lesson = touch(progress, key, now);
  return { ...progress, [key]: { ...lesson, completedAt: lesson.completedAt ?? now } };
};

export const isCompleted = (progress: TrackProgress, trackId: string, lessonId: string) =>
  progress[progressKey(trackId, lessonId)]?.completedAt !== undefined;

/** Lessons open one after another: the first, then each one whose predecessor is completed. */
export function isUnlocked(progress: TrackProgress, trackId: string, lessons: readonly Lesson[], index: number) {
  return index === 0 || isCompleted(progress, trackId, lessons[index].id)
    || isCompleted(progress, trackId, lessons[index - 1].id);
}

/** The first lesson still to be done, or the last one when everything is done. */
export function nextLessonIndex(progress: TrackProgress, trackId: string, lessons: readonly Lesson[]) {
  const index = lessons.findIndex((lesson) => !isCompleted(progress, trackId, lesson.id));
  return index < 0 ? lessons.length - 1 : index;
}

export const completedCount = (progress: TrackProgress, trackId: string, lessons: readonly Lesson[]) =>
  lessons.filter((lesson) => isCompleted(progress, trackId, lesson.id)).length;

export const passedCount = (progress: TrackProgress, key: string, mode: Mode, itemIds: readonly string[]) =>
  itemIds.filter((id) => progress[key]?.passed[mode]?.includes(id)).length;

/** Items answered correctly in at least one practice mode. */
export const practisedItems = (progress: TrackProgress, key: string, itemIds: readonly string[]) => {
  const passed = new Set(Object.values(progress[key]?.passed ?? {}).flat());
  return itemIds.filter((id) => passed.has(id)).length;
};
