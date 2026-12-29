import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { StudyActionButton, StudyPanel, StudyScreen, StudyText } from '@/components/ui/study-screen';
import { VideoCard } from '@/features/youtube/components/video-cards';
import {
  filters, forYou, levelNames, levels, longVideos, matchesFilter, shortVideos, trending, type LibraryVideo,
} from '@/features/youtube/data/library';
import { useFollowedChannels } from '@/features/youtube/hooks/use-followed-channels';
import { useVideoLibrary } from '@/features/youtube/hooks/use-video-library';
import { useWatchProgress } from '@/features/youtube/hooks/use-watch-progress';

const PAGE = 20;

/** Every recent video of one channel, Shorts last. */
export function VideoChannelScreen() {
  const { channelId } = useLocalSearchParams<{ channelId: string }>();
  const library = useVideoLibrary();
  const channel = library.channels.find((item) => item.id === channelId);
  const own = library.videos.filter((video) => video.channelId === channelId);
  return (
    <VideoList key={channelId} title={channel?.name ?? 'Kênh'} description={channel?.description}
      library={library} videos={[...longVideos(own), ...shortVideos(own)]} />
  );
}

/** Everything behind one shelf's "Xem tất cả". */
export function VideoSectionScreen() {
  const { section, filter: requested } = useLocalSearchParams<{ section: string; filter?: string }>();
  const library = useVideoLibrary();
  const { entries } = useWatchProgress();
  const followed = useFollowedChannels(library.channels.map((channel) => channel.id));
  const [now] = useState(() => Date.now());
  const filter = filters.find((item) => item === requested) ?? 'all';
  const videos = library.videos.filter((video) => matchesFilter(video, filter));
  const level = levels.find((item) => item === section);
  const [title, list]: [string, LibraryVideo[]] = level ? [levelNames[level], longVideos(videos, level)]
    : section === 'trending' ? ['Đang thịnh hành', trending(videos, now)]
      : ['Dành cho bạn', forYou(videos, entries, followed)];
  return <VideoList key={`${section}:${filter}`} title={title} library={library} videos={list} />;
}

function VideoList({ title, description, library, videos }: {
  title: string; description?: string; library: ReturnType<typeof useVideoLibrary>; videos: LibraryVideo[];
}) {
  const [limit, setLimit] = useState(PAGE);
  return (
    <StudyScreen title={title} subtitle={description} back="/videos">
      {library.pending && <ActivityIndicator />}
      {library.error && <StudyActionButton label="Không tải được video. Thử lại" onPress={library.retry} />}
      {videos.slice(0, limit).map((video) => <VideoCard key={video.videoId} video={video} />)}
      {!library.pending && !library.error && !videos.length && <StudyPanel><StudyText>Chưa có video.</StudyText></StudyPanel>}
      {videos.length > limit && <StudyActionButton secondary label="Xem thêm video" onPress={() => setLimit((value) => value + PAGE)} />}
    </StudyScreen>
  );
}
