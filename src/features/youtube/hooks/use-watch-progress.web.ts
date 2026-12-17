import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { parseWatchList, upsertWatch, type WatchEntry } from '@/features/youtube/utils/watch-progress';
import { deviceStorage } from '@/shared/utils/device-storage';

const server = env.apiBaseUrl.replace(/[^A-Za-z0-9]+/g, '-');
let writing: Promise<unknown> = Promise.resolve();

/**
 * Videos the signed-in learner has watched, newest first, kept in this browser. The phone app keeps the
 * same list in a file; the list is capped, so local storage is large enough here.
 */
export function useWatchProgress() {
  const user = useCurrentUser();
  const name = `miraigo.watch-v1.${server}.${user.data?.id ?? 'guest'}`;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['youtube', 'watch', name],
    enabled: !user.isPending,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async () => parseWatchList((await deviceStorage.get(name)) ?? '[]'),
  });

  const ready = query.isSuccess;
  const save = useCallback((entry: WatchEntry) => {
    // Writing before the stored list has been read would replace it.
    if (!ready) return;
    const list = queryClient.setQueryData<WatchEntry[]>(['youtube', 'watch', name], (old) => upsertWatch(old ?? [], entry));
    writing = writing.then(() => deviceStorage.set(name, JSON.stringify(list))).catch(() => undefined);
  }, [name, ready, queryClient]);

  return { entries: query.data ?? [], ready, failed: query.isError, save };
}
