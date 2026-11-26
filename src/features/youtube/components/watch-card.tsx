import { Image } from 'expo-image';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { shadowingGreen } from '@/features/youtube/components/controls';
import { timeAgo, watchPercent, type WatchEntry } from '@/features/youtube/utils/watch-progress';
import { formatTime } from '@/features/youtube/utils/youtube';

/** A watched video with how far the learner got. */
export function WatchCard({ entry, now, onPress, style }: {
  entry: WatchEntry;
  now: number;
  onPress: () => void;
  /** Colours of the screen the card sits on. */
  style?: StyleProp<ViewStyle>;
}) {
  const palette = useLearnerPalette();
  const percent = watchPercent(entry);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entry.title}. Đã hoàn thành ${percent}%. ${timeAgo(entry.updatedAt, now)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: palette.surface, borderColor: palette.border }, style, pressed && styles.pressed]}>
      <View style={styles.picture}>
        <Image source={`https://i.ytimg.com/vi/${entry.videoId}/mqdefault.jpg`} style={styles.thumbnail} contentFit="cover" />
        <ThemedText style={styles.duration}>{formatTime(entry.duration)}</ThemedText>
      </View>
      <View style={styles.copy}>
        <ThemedText type="smallBold" numberOfLines={2}>{entry.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">{timeAgo(entry.updatedAt, now)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Đã hoàn thành: <ThemedText type="smallBold">{percent}%</ThemedText>
        </ThemedText>
        <View style={[styles.track, { backgroundColor: palette.border }]}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 10, padding: 8, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  picture: { width: 128, alignSelf: 'center' },
  thumbnail: { width: '100%', aspectRatio: 16 / 9, borderRadius: 10 },
  duration: {
    position: 'absolute', right: 4, bottom: 4, paddingHorizontal: 5, borderRadius: 5, overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.75)', color: '#FFFFFF', fontSize: 11, lineHeight: 16,
  },
  copy: { flex: 1, gap: 2 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: shadowingGreen },
  pressed: { opacity: 0.7 },
});
