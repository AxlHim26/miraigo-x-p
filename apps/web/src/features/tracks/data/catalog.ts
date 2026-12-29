import { n5Starter } from '@/features/tracks/data/n5-starter';
import { n3Starter } from '@/features/tracks/data/n3-starter';
import { n4Starter } from '@/features/tracks/data/n4-starter';
import type { Lesson, Track, Unit } from '@/features/tracks/data/types';

export const tracks: readonly Track[] = [n5Starter, n4Starter, n3Starter];

export const lessonsOf = (track: Track): Lesson[] => track.units.flatMap((unit) => unit.lessons);

export const findTrack = (id: string | undefined) => tracks.find((track) => track.id === id);

export function findLesson(track: Track, id: string | undefined): { lesson: Lesson; unit: Unit; index: number } | undefined {
  const index = lessonsOf(track).findIndex((lesson) => lesson.id === id);
  if (index < 0) return undefined;
  const lesson = lessonsOf(track)[index];
  const unit = track.units.find((item) => item.lessons.includes(lesson))!;
  return { lesson, unit, index };
}
