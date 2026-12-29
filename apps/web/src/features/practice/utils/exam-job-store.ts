import { create } from 'zustand';

type ExamJobState = {
  /** The exam being written, with the account that started it: the server only shows a job to its owner. */
  job: { id: string; userId: number } | null;
  setJob: (job: ExamJobState['job']) => void;
};

/** Kept outside the screen, so leaving and coming back still finds the exam the server is writing. */
export const useExamJobStore = create<ExamJobState>((set) => ({
  job: null,
  setJob: (job) => set({ job }),
}));
