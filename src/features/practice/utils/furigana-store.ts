import { create } from 'zustand';

/** Whether JLPT text shows furigana; one switch for the exam and the review. */
export const useFurigana = create<{ visible: boolean; toggle: () => void }>((set) => ({
  visible: true,
  toggle: () => set((state) => ({ visible: !state.visible })),
}));
