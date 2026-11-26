import { useQueries } from '@tanstack/react-query';

import { isPlayable, type LibraryVideo } from '@/features/youtube/data/library';
import { channelVideosQuery, useChannels } from '@/features/youtube/hooks/use-youtube';

/** The recent videos of every listed channel. A channel that fails to load is left out. */
export function useVideoLibrary() {
  const channels = useChannels();
  const results = useQueries({ queries: (channels.data ?? []).map((channel) => channelVideosQuery(channel.id)) });
  const videos = results.flatMap((result, index): LibraryVideo[] => {
    const channel = channels.data![index];
    return (result.data ?? []).map((video) => ({
      videoId: video.videoId,
      title: video.title,
      publishedAt: video.publishedAt,
      views: video.views ?? null,
      isShort: video.isShort,
      channelId: channel.id,
      channelName: channel.name,
      category: channel.category,
      level: channel.level,
    })).filter(isPlayable);
  });
  const allFailed = results.length > 0 && results.every((result) => result.isError);
  return {
    channels: channels.data ?? [],
    videos,
    pending: channels.isPending || (results.length > 0 && results.every((result) => result.isPending)),
    error: channels.error ?? (allFailed ? results[0].error : null),
    /** Some channels are missing from `videos`. */
    partial: !allFailed && results.some((result) => result.isError),
    retry: () => {
      if (channels.isError) void channels.refetch();
      for (const result of results) if (result.isError) void result.refetch();
    },
  };
}
