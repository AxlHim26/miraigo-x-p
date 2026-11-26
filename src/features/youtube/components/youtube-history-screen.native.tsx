import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerControl, LearnerHeading } from '@/components/ui/learner-glass';
import { WatchCard } from '@/features/youtube/components/watch-card';
import { useWatchProgress } from '@/features/youtube/hooks/use-watch-progress';
import { videoHref } from '@/features/youtube/utils/youtube';

/** Every watched video kept on this device. */
export function YouTubeHistoryScreen() {
  const router = useRouter();
  const { entries, ready, failed } = useWatchProgress();
  const [now] = useState(() => Date.now());
  return (
    <LearnerCanvas>
      <LearnerBack href="/" label="Trang chủ" />
      <LearnerHeading title="Xem gần đây" description="Tiến độ được lưu trên thiết bị này." />
      {!ready && !failed && <ActivityIndicator />}
      {failed && <ThemedText>Chưa đọc được lịch sử xem.</ThemedText>}
      {ready && entries.length === 0 && (
        <>
          <ThemedText>Bạn chưa xem video nào.</ThemedText>
          <LearnerControl label="Chọn video để shadowing" tone="accent" onPress={() => router.push('/practice/youtube' as Href)} />
        </>
      )}
      {entries.map((entry) => (
        <WatchCard
          key={entry.videoId}
          entry={entry}
          now={Math.max(now, entry.updatedAt)}
          onPress={() => router.push(videoHref(entry.videoId, entry.channelId) as Href)}
        />
      ))}
    </LearnerCanvas>
  );
}
