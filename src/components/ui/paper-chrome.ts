import { create } from 'zustand';

/** Set by a screen drawn on paper, so the app shell can colour the status-bar area to match and drop its own header. */
export const usePaperChrome = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({ on: false, set: (on) => set({ on }) }));
