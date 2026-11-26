import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useLearnerPalette } from '@/components/ui/learner-glass';
import { StudyIcon, studySymbol } from '@/components/ui/study-icon';
import { studyColors } from '@/constants/study-colors';
import { categoryNames, formatViews, levelNames, videoImage, type LibraryVideo } from '@/features/youtube/data/library';
import { timeAgo } from '@/features/youtube/utils/watch-progress';
import { videoHref } from '@/features/youtube/utils/youtube';

const eye = studySymbol('eye', 'visibility');
const categoryColors = { podcast: '#8B7CF6', daily: '#10B981', lesson: '#F59E0B', news: '#EF4444' } as const;

export const useVideoColors = () => studyColors[useLearnerPalette().dark ? 'dark' : 'light'];

export function CategoryTag({ category }: { category: keyof typeof categoryColors }) {
  return (
    <View style={[styles.tag, { backgroundColor: `${categoryColors[category]}2E` }]}>
      <Text style={[styles.tagText, { color: categoryColors[category] }]}>{categoryNames[category]}</Text>
    </View>
  );
}

function Thumbnail({ videoId, views }: { videoId: string; views?: number | null }) {
  return (
    <View>
      <Image source={videoImage(videoId)} style={styles.image} contentFit="cover" />
      {views != null && (
        <View style={styles.views}>
          <StudyIcon name={eye} color="#FFFFFF" size={12} />
          <Text style={styles.viewsText}>{formatViews(views)}</Text>
        </View>
      )}
    </View>
  );
}

/** A video: large on a shelf or in a list, small in the two-column grid. */
export function VideoCard({ video, style, compact }: { video: LibraryVideo; style?: StyleProp<ViewStyle>; compact?: boolean }) {
  const router = useRouter();
  const colors = useVideoColors();
  const [now] = useState(() => Date.now());
  const published = Date.parse(video.publishedAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${video.title}, ${video.channelName}`}
      onPress={() => router.push(videoHref(video.videoId, video.channelId) as Href)}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style, pressed && styles.pressed]}>
      <Thumbnail videoId={video.videoId} views={video.views} />
      <View style={styles.copy}>
        <Text numberOfLines={2} style={[compact ? styles.smallTitle : styles.title, { color: colors.title }]}>{video.title}</Text>
        <Text numberOfLines={1} style={[styles.small, { color: colors.secondary }]}>{video.channelName}</Text>
        <View style={styles.row}>
          <CategoryTag category={video.category} />
          {!Number.isNaN(published) && <Text style={[styles.small, { color: colors.secondary }]}>{timeAgo(published, now)}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

/** A channel shown as a playlist. */
export function ChannelCard({ name, description, category, level, count, cover, onPress, style }: {
  name: string;
  description: string;
  category: keyof typeof categoryColors;
  level: keyof typeof levelNames;
  count: number;
  /** Video whose picture stands for the channel. */
  cover?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useVideoColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Kênh ${name}, ${count} video mới nhất`} onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style, pressed && styles.pressed]}>
      {cover ? <Thumbnail videoId={cover} /> : <View style={[styles.image, { backgroundColor: colors.iconFill }]} />}
      <View style={styles.copy}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.title }]}>{name}</Text>
        <Text numberOfLines={2} style={[styles.small, styles.description, { color: colors.secondary }]}>{description}</Text>
        <View style={styles.spread}>
          <Text style={[styles.count, { color: colors.title }]}>{count} video · {levelNames[level]}</Text>
          <CategoryTag category={category} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 16 / 9 },
  views: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 2 },
  viewsText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  copy: { padding: 10, gap: 5 },
  title: { fontSize: 14, fontWeight: '800', lineHeight: 20 },
  smallTitle: { fontSize: 12, fontWeight: '700', lineHeight: 17, minHeight: 34 },
  small: { fontSize: 11, fontWeight: '500' },
  description: { minHeight: 30, lineHeight: 15 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  count: { flex: 1, fontSize: 12, fontWeight: '700' },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  tagText: { fontSize: 10, fontWeight: '800' },
  pressed: { opacity: 0.75 },
});
