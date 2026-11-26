import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { useCallback } from 'react';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { parseTrackProgress, type TrackProgress } from '@/features/tracks/data/progress';

const server = env.apiBaseUrl.replace(/[^A-Za-z0-9]+/g, '-');
let writing: Promise<unknown> = Promise.resolve();

/** Progress through the packaged courses, kept on this device per signed-in learner. */
export function useTrackProgress() {
  const user = useCurrentUser();
  const name = `course-progress-v1-${server}-${user.data?.id ?? 'guest'}.json`;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['tracks', 'progress', name],
    enabled: !user.isPending,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async () => {
      const file = new File(Paths.document, name);
      return file.exists ? parseTrackProgress(await file.text()) : {};
    },
  });
  const ready = query.isSuccess;

  const update = useCallback((change: (progress: TrackProgress) => TrackProgress) => {
    // Writing before the stored progress has been read would erase it.
    if (!ready) return;
    const next = queryClient.setQueryData<TrackProgress>(['tracks', 'progress', name], (old = {}) => change(old));
    writing = writing
      .then(async () => {
        const file = new File(Paths.document, name);
        if (!file.exists) file.create();
        await file.write(JSON.stringify(next));
      })
      .catch((error: unknown) => {
        if (__DEV__) console.warn('[courses] could not save progress:', error);
      });
  }, [name, ready, queryClient]);

  return { progress: query.data ?? {}, ready, failed: query.isError, update };
}
