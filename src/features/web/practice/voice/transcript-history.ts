import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const MAX_ITEMS = 10;

export type TranscriptLine = { id: number; text: string; language: string; start?: number; end?: number };

export type TranscriptEntry = {
  id: string;
  fileName: string;
  size: number;
  createdAt: string;
  /** Length, processing time and model, when the AI platform reported them. */
  info: string | null;
  lines: TranscriptLine[];
};

type TranscriptHistory = {
  items: TranscriptEntry[];
  add: (entry: Omit<TranscriptEntry, "id" | "createdAt">) => void;
  remove: (id: string) => void;
  clear: () => void;
};

/** The last ten transcriptions are kept in this browser (the text only, not the audio file). */
export const useTranscriptHistory = create<TranscriptHistory>()(
  persist(
    (set) => ({
      items: [],
      add: (entry) =>
        set((state) => ({
          items: [{ ...entry, id: `${Date.now()}`, createdAt: new Date().toISOString() }, ...state.items].slice(0, MAX_ITEMS),
        })),
      remove: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "miraigo.transcribe-history",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
