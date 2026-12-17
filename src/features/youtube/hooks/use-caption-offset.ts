import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { useCallback } from 'react';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { channelOffsets, presetOffsets } from '@/features/youtube/data/caption-offsets';
import { clampOffset, parseOffsets, withOffset } from '@/features/youtube/utils/caption-offset';

const server = env.apiBaseUrl.replace(/[^A-Za-z0-9]+/g, '-');
let writing: Promise<unknown> = Promise.resolve();
const keyOf = (name: string) => ['youtube', 'caption-offset', name];

/**
 * How late captions should appear in one video (see caption-offset.ts). The learner's own setting, kept on this
 * device, wins over the correction found beforehand for that video (`auto`).
 */
export function useCaptionOffset(videoId: string, channelId?: string) {
  const user = useCurrentUser();
  const name = `caption-offset-v1-${server}-${user.data?.id ?? 'guest'}.json`;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: keyOf(name),
    enabled: !user.isPending,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async () => {
      const file = new File(Paths.document, name);
      return file.exists ? parseOffsets(await file.text()) : {};
    },
  });

  const ready = query.isSuccess;
  // Checked for this very video, else the offset the checked videos of its channel share.
  const fromVideo = presetOffsets[videoId];
  const auto = clampOffset(fromVideo ?? (channelId ? channelOffsets[channelId] : undefined) ?? 0);
  const autoFrom = auto === 0 ? null : fromVideo !== undefined ? 'video' as const : 'channel' as const;
  const set = useCallback((offset: number) => {
    // Writing before the stored offsets have been read would replace them.
    if (!ready) return;
    const stored = queryClient.setQueryData<Record<string, number>>(keyOf(name), (old) => withOffset(old ?? {}, videoId, offset, auto));
    writing = writing
      .then(async () => {
        const file = new File(Paths.document, name);
        if (!file.exists) file.create();
        await file.write(JSON.stringify(stored));
      })
      .catch((error: unknown) => {
        if (__DEV__) console.warn('[youtube] could not save the caption offset:', error);
      });
  }, [name, ready, queryClient, videoId, auto]);

  return { offset: clampOffset(query.data?.[videoId] ?? auto), auto, autoFrom, ready, set };
}
