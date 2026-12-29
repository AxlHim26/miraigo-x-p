import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { useCallback } from 'react';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { parseWatchList, upsertWatch, type WatchEntry } from '@/features/youtube/utils/watch-progress';

const server = env.apiBaseUrl.replace(/[^A-Za-z0-9]+/g, '-');
let writing: Promise<unknown> = Promise.resolve();

/**
 * Videos the signed-in learner has watched, newest first, kept on this device. A file is used because the
 * list outgrows what secure storage accepts.
 */
export function useWatchProgress() {
  const user = useCurrentUser();
  const name = `watch-v1-${server}-${user.data?.id ?? 'guest'}.json`;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['youtube', 'watch', name],
    enabled: !user.isPending,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async () => {
      const file = new File(Paths.document, name);
      return file.exists ? parseWatchList(await file.text()) : [];
    },
  });

  const ready = query.isSuccess;
  const save = useCallback((entry: WatchEntry) => {
    // Writing before the stored list has been read would replace it.
    if (!ready) return;
    const list = queryClient.setQueryData<WatchEntry[]>(['youtube', 'watch', name], (old) => upsertWatch(old ?? [], entry));
    writing = writing
      .then(async () => {
        const file = new File(Paths.document, name);
        if (!file.exists) file.create();
        await file.write(JSON.stringify(list));
      })
      .catch((error: unknown) => {
        if (__DEV__) console.warn('[youtube] could not save watch progress:', error);
      });
  }, [name, ready, queryClient]);

  return { entries: query.data ?? [], ready, failed: query.isError, save };
}
