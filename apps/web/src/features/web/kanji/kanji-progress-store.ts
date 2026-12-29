import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { learnerStateStorage } from "@/integrations/api/learner-state";

// Kept on the server so the roadmap follows the learner; the browser copy is the offline fallback.
const server = learnerStateStorage("kanji-progress");

type KanjiProgressState = {
  /** lessonKey → best score (0–100) */
  lessons: Record<string, number>;
  /** stageKey → best score (0–100) of the whole-stage practice */
  stages: Record<string, number>;
  /** glyphs marked "chưa nhớ" in flashcard review, most recent first */
  reviewAgain: string[];
  recordLesson: (key: string, score: number) => void;
  recordStage: (key: string, score: number) => void;
  markReview: (glyph: string, remembered: boolean) => void;
};

export const useKanjiProgressStore = create<KanjiProgressState>()(
  persist(
    (set) => ({
      lessons: {},
      stages: {},
      reviewAgain: [],
      recordLesson: (key, score) =>
        set((state) => ({ lessons: { ...state.lessons, [key]: Math.max(score, state.lessons[key] ?? 0) } })),
      recordStage: (key, score) =>
        set((state) => ({ stages: { ...state.stages, [key]: Math.max(score, state.stages[key] ?? 0) } })),
      markReview: (glyph, remembered) =>
        set((state) => {
          const rest = state.reviewAgain.filter((item) => item !== glyph);
          return { reviewAgain: remembered ? rest : [glyph, ...rest].slice(0, 300) };
        }),
    }),
    {
      name: "kanji-roadmap-progress",
      storage: createJSONStorage(() => ({
        getItem: (name: string) => server.get(name),
        setItem: (name: string, value: string) => server.set(name, value).catch(() => undefined),
        removeItem: async (name: string) => window.localStorage.removeItem(name),
      })),
      partialize: ({ lessons, stages, reviewAgain }) => ({ lessons, stages, reviewAgain }),
    },
  ),
);
