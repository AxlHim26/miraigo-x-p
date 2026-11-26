import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { studyColors } from '@/constants/study-colors';
import { shadowingGreen } from '@/features/youtube/components/controls';
import { WatchCard } from '@/features/youtube/components/watch-card';
import { useWatchProgress } from '@/features/youtube/hooks/use-watch-progress';
import { videoHref } from '@/features/youtube/utils/youtube';

const HOME_COUNT = 3;

/** "Recently watched" on the home screen; nothing is shown until a video has been played. */
export function RecentVideos() {
  const router = useRouter();
  const { entries } = useWatchProgress();
  const colors = studyColors[useLearnerPalette().dark ? 'dark' : 'light'];
  const [now, setNow] = useState(() => Date.now());
  // The home screen stays mounted, so the "x minutes ago" labels are brought up to date when it is shown again.
  useFocusEffect(useCallback(() => setNow(Date.now()), []));
  if (entries.length === 0) return null;
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <View style={styles.title}>
          <ThemedText accessibilityRole="header" type="smallBold">Xem gần đây</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">Video bạn vừa mở</ThemedText>
        </View>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/practice/youtube/history' as Href)}
          style={styles.all}>
          <ThemedText type="smallBold" style={styles.allText}>Xem tất cả ›</ThemedText>
        </Pressable>
      </View>
      {entries.slice(0, HOME_COUNT).map((entry) => (
        <WatchCard
          key={entry.videoId}
          entry={entry}
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          now={Math.max(now, entry.updatedAt)}
          onPress={() => router.push(videoHref(entry.videoId, entry.channelId) as Href)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  title: { flex: 1 },
  all: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  allText: { color: shadowingGreen },
});
