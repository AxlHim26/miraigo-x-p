import { Image } from 'expo-image';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { studySymbol } from '@/components/ui/study-icon';
import { Chip, shadowingGreen, shadowingGreenWash } from '@/features/youtube/components/controls';
import { formatDate } from '@/features/youtube/utils/youtube';
import type { ChannelVideo } from '@/integrations/ai/ai-client';

const icons = {
  next: studySymbol('forward.end.fill', 'skip_next'),
  open: studySymbol('chevron.up', 'expand_less'),
  close: studySymbol('chevron.down', 'expand_more'),
};

/** The channel's latest videos, numbered, with the one being played marked. */
export function PlaylistPanel({ channelName, videos, videoId, expanded, onToggle, onSelect }: {
  channelName: string;
  videos: ChannelVideo[];
  videoId: string;
  expanded: boolean;
  onToggle: () => void;
  onSelect: (videoId: string) => void;
}) {
  const palette = useLearnerPalette();
  const next = videos[videos.findIndex((video) => video.videoId === videoId) + 1];

  return (
    <View style={[styles.panel, expanded && styles.expanded, { borderColor: palette.border }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={onToggle}
          style={styles.title}>
          <ThemedText type="smallBold" numberOfLines={1}>Danh sách · {channelName}</ThemedText>
        </Pressable>
        <Chip label="Video tiếp theo" icon={icons.next} disabled={!next} onPress={() => next && onSelect(next.videoId)} />
        <Chip label={expanded ? 'Thu danh sách' : 'Mở danh sách'} icon={expanded ? icons.close : icons.open} onPress={onToggle} />
      </View>
      {expanded && (
        <FlatList
          data={videos}
          keyExtractor={(video) => video.videoId}
          contentContainerStyle={styles.list}
          renderItem={({ item, index }) => {
            const current = item.videoId === videoId;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                disabled={current}
                onPress={() => onSelect(item.videoId)}
                style={({ pressed }) => [
                  styles.video,
                  { borderColor: current ? shadowingGreen : palette.border, backgroundColor: current ? shadowingGreenWash : 'transparent' },
                  pressed && styles.pressed,
                ]}>
                <View style={[styles.number, { backgroundColor: current ? shadowingGreen : palette.surface }]}>
                  <ThemedText type="smallBold" style={current && styles.currentNumber}>{index + 1}</ThemedText>
                </View>
                <Image source={item.thumbnailUrl} style={styles.thumbnail} contentFit="cover" />
                <View style={styles.copy}>
                  <ThemedText type="small" numberOfLines={2} style={current && { color: shadowingGreen }}>{item.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">{formatDate(item.publishedAt)}</ThemedText>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { marginHorizontal: 8, marginTop: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, overflow: 'hidden' },
  expanded: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 6, paddingVertical: 6 },
  title: { flex: 1, minHeight: 40, justifyContent: 'center' },
  list: { padding: 8, gap: 8 },
  video: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderWidth: 1, borderRadius: 12 },
  number: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  currentNumber: { color: '#FFFFFF' },
  thumbnail: { width: 88, aspectRatio: 16 / 9, borderRadius: 8 },
  copy: { flex: 1 },
  pressed: { opacity: 0.7 },
});
