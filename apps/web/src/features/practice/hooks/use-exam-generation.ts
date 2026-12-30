import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { reviewExamsKey } from '@/features/lecturer/services/review-service';
import { getExamGeneration, startExamGeneration } from '@/features/practice/services/jlpt-service';
import { useExamJobStore } from '@/features/practice/utils/exam-job-store';
import { ApiError } from '@/shared/utils/api-error';

const POLL_MS = 3000;
const isGone = (error: unknown) => error instanceof ApiError && error.status === 404;

function startErrorText(error: unknown) {
  if (error instanceof ApiError && error.status === 403) return 'Chỉ admin hoặc giảng viên tạo được đề bằng AI.';
  return error instanceof Error && error.message ? error.message : 'Chưa bắt đầu tạo đề được. Hãy thử lại.';
}

/** Starts an AI-written exam on the server and follows it, also after leaving the screen and coming back. */
export function useExamGeneration() {
  const queryClient = useQueryClient();
  const userId = useCurrentUser().data?.id;
  const { job: stored, setJob } = useExamJobStore();
  const jobId = stored && stored.userId === userId ? stored.id : null;

  const start = useMutation({
    mutationFn: startExamGeneration,
    onSuccess: (job) => {
      if (userId === undefined) return;
      // Usually the exam is finished in this first answer, so show it without asking again.
      queryClient.setQueryData(['jlpt', 'ai-exam', job.id], job);
      setJob({ id: job.id, userId });
    },
  });
  const job = useQuery({
    queryKey: ['jlpt', 'ai-exam', jobId],
    enabled: jobId !== null,
    queryFn: ({ signal }) => getExamGeneration(jobId!, signal),
    retry: (count, error) => count < 1 && !isGone(error),
    // A dropped connection must not end the wait: keep asking until the job itself has ended or is gone.
    refetchInterval: (query) => {
      if (isGone(query.state.error)) return false;
      return query.state.data && query.state.data.state !== 'RUNNING' ? false : POLL_MS;
    },
  });
  const done = job.data?.state === 'DONE';
  useEffect(() => {
    if (!done) return;
    void queryClient.invalidateQueries({ queryKey: reviewExamsKey });
    void queryClient.invalidateQueries({ queryKey: ['jlpt', 'published-exams'] });
  }, [done, queryClient]);

  return {
    active: jobId !== null,
    job: job.data,
    /** The server no longer knows this job, for example after a restart. */
    gone: isGone(job.error),
    /** The last check failed; the next one runs by itself. */
    offline: job.error !== null && !isGone(job.error),
    start: (level: string) => start.mutate(level),
    starting: start.isPending,
    startError: start.isError ? startErrorText(start.error) : null,
    reset: () => {
      setJob(null);
      start.reset();
    },
  };
}
