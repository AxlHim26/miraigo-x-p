import { create } from 'zustand';

const SIZES = [0.9, 1, 1.15, 1.3] as const;

/** Reading preferences for JLPT text, shared by the exam and the review: furigana on or off, and the text size. */
export const useFurigana = create<{ visible: boolean; size: number; toggle: () => void; bigger: () => void; smaller: () => void }>((set) => ({
  visible: true,
  size: 1,
  toggle: () => set((state) => ({ visible: !state.visible })),
  bigger: () => set((state) => ({ size: SIZES[Math.min(SIZES.length - 1, SIZES.indexOf(state.size as never) + 1)] })),
  smaller: () => set((state) => ({ size: SIZES[Math.max(0, SIZES.indexOf(state.size as never) - 1)] })),
}));
