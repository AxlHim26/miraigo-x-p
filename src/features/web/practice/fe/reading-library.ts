import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { ReadingExercise } from "./reading";

const MAX_SAVED = 30;

export type SavedReading = { exercise: ReadingExercise; savedAt: string; score?: { correct: number; total: number } };

type ReadingLibrary = {
  items: SavedReading[];
  /** Keeps a generated passage; a passage that is already saved moves to the front instead of repeating. */
  save: (exercise: ReadingExercise) => void;
  remove: (id: string) => void;
  /** The result of the last time every question was answered. */
  setScore: (id: string, correct: number, total: number) => void;
};

/** Every passage the AI generates is kept in this browser, newest first, so it survives a reload. */
export const useReadingLibrary = create<ReadingLibrary>()(
  persist(
    (set) => ({
      items: [],
      save: (exercise) =>
        set((state) => ({
          items: [
            { exercise, savedAt: new Date().toISOString() },
            ...state.items.filter((item) => item.exercise.id !== exercise.id),
          ].slice(0, MAX_SAVED),
        })),
      remove: (id) => set((state) => ({ items: state.items.filter((item) => item.exercise.id !== id) })),
      setScore: (id, correct, total) =>
        set((state) => ({
          items: state.items.map((item) => (item.exercise.id === id ? { ...item, score: { correct, total } } : item)),
        })),
    }),
    {
      name: "miraigo.reading-library",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
