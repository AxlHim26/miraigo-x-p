import { useQuery } from '@tanstack/react-query';

import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { followedChannelsKey, readDeviceBookmark } from '@/shared/hooks/use-device-bookmark';

export const channelBookmark = (channelId: string) => `channel.${channelId}`;

/** Which of these channels the learner follows (kept on this device). */
export function useFollowedChannels(channelIds: readonly string[]): readonly string[] {
  const userId = useCurrentUser().data?.id;
  const ids = [...channelIds].sort();
  const query = useQuery({
    queryKey: [...followedChannelsKey, userId, ids],
    enabled: userId !== undefined && ids.length > 0,
    staleTime: Infinity,
    queryFn: async () => {
      const followed = await Promise.all(ids.map((id) => readDeviceBookmark(userId!, channelBookmark(id))));
      return ids.filter((_, index) => followed[index]);
    },
  });
  return query.data ?? [];
}
