import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { savedItemsApi } from '@/integrations/api/learner-state';
import { deviceStorage } from '@/shared/utils/device-storage';

// Saved items live on the server (/api/v1/me/saved-items) so web and app share them. Demo mode keeps them on the device.
const server = Array.from(env.apiBaseUrl.replace(/\/$/, ''), (character) => character.codePointAt(0)!.toString(16)).join('.');
const bookmarkKey = (userId: number | undefined, item: string) => `miraigo.bookmark.${server}.${userId}.${item}`;
const savedItemsKey = (userId: number | undefined) => ['saved-items', userId] as const;

export const followedChannelsKey = ['youtube', 'followed'] as const;

const demoSaved = new Set(['lesson.9100.9401', 'jlpt.9900', 'word.9701', 'word.9703', 'speaking.gioi-thieu']);
let savedList: { userId: number; items: Promise<Set<string>> } | null = null;

function loadSaved(userId: number) {
  if (savedList?.userId !== userId) {
    const items = savedItemsApi.list().then((list) => new Set(list));
    items.catch(() => { if (savedList?.items === items) savedList = null; });
    savedList = { userId, items };
  }
  return savedList.items;
}

export async function readDeviceBookmark(userId: number, item: string) {
  if (!env.demoMode) return (await loadSaved(userId)).has(item);
  const stored = await deviceStorage.get(bookmarkKey(userId, item));
  return stored === 'saved' || (stored == null && demoSaved.has(item));
}

function afterSave(queryClient: QueryClient, userId: number | undefined, item: string) {
  if (item.startsWith('word.')) void queryClient.invalidateQueries({ queryKey: ['vocabulary', 'favorites', userId] });
  if (item.startsWith('channel.')) void queryClient.invalidateQueries({ queryKey: followedChannelsKey });
}

export function useDeviceBookmark(item: string) {
  const userId = useCurrentUser().data?.id;
  const queryKey = ['bookmark', bookmarkKey(userId, item)] as const;
  const bookmark = useQuery({
    queryKey,
    enabled: userId !== undefined,
    queryFn: () => userId === undefined ? false : readDeviceBookmark(userId, item),
    staleTime: Infinity,
  });
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (saved: boolean) => {
      if (env.demoMode) await deviceStorage.set(bookmarkKey(userId, item), saved ? 'saved' : 'removed');
      else {
        await savedItemsApi.set(item, saved);
        if (userId !== undefined && savedList?.userId === userId) {
          const items = await savedList.items.catch(() => new Set<string>());
          if (saved) items.add(item);
          else items.delete(item);
        }
      }
      return saved;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: savedItemsKey(userId) });
      afterSave(queryClient, userId, item);
    },
  });

  return {
    saved: bookmark.data === true,
    enabled: userId !== undefined && bookmark.isSuccess && !save.isPending,
    failed: bookmark.isError || save.isError,
    userId,
    toggle: () => save.mutate(!bookmark.data),
  };
}
