import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type ExamJobState = {
  /** The exam being written, with the account that started it: the server only shows a job to its owner. */
  job: { id: string; userId: number } | null;
  setJob: (job: ExamJobState['job']) => void;
};

/** Kept for the browser tab, so a page change or a reload still finds the exam the server is writing. */
export const useExamJobStore = create<ExamJobState>()(persist((set) => ({
  job: null,
  setJob: (job) => set({ job }),
}), { name: 'miraigo-exam-job', storage: createJSONStorage(() => sessionStorage) }));
