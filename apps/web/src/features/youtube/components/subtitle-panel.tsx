import { useEffect, useRef, useState, type ReactElement } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { studySymbol } from '@/components/ui/study-icon';
import { Chip } from '@/features/youtube/components/controls';
import { SubtitleSearch } from '@/features/youtube/components/subtitle-search';
import type { Loop } from '@/features/youtube/utils/subtitles';
import type { CaptionLine } from '@/integrations/ai/ai-client';

const icons = {
  search: studySymbol('magnifyingglass', 'search'),
  close: studySymbol('xmark', 'close'),
};

const loopLabel = (loop: Loop) => (!loop ? 'AB' : loop.to === null ? 'A → ?' : 'A ↔ B');

/** The scrolling list of lines with search and A–B repeat. */
export function SubtitlePanel({ lines, follow, loop, notice, renderLine, onPick, onLoop, onClose }: {
  lines: CaptionLine[];
  /** Line to keep in view, or -1 to leave the list where it is. */
  follow: number;
  loop: Loop;
  notice?: string;
  renderLine: (line: CaptionLine, index: number) => ReactElement;
  /** A line chosen from the search results. */
  onPick: (index: number) => void;
  onLoop: () => void;
  onClose: () => void;
}) {
  const palette = useLearnerPalette();
  const list = useRef<FlatList<CaptionLine>>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!searching && follow >= 0) list.current?.scrollToIndex({ index: follow, viewPosition: 0.25, animated: true });
  }, [follow, searching]);

  return (
    <View style={[styles.panel, { borderColor: palette.border }]}>
      <View style={[styles.header, { borderColor: palette.border }]}>
        <ThemedText type="smallBold" style={styles.title}>Phụ đề</ThemedText>
        <Chip label="Tìm trong phụ đề" icon={icons.search} onPress={() => setSearching(true)} />
        <Chip
          label={!loop ? 'Lặp đoạn A đến B: đặt điểm A ở câu hiện tại' : loop.to === null ? 'Đặt điểm B ở câu hiện tại' : 'Tắt lặp đoạn'}
          text={loopLabel(loop)}
          selected={!!loop}
          onPress={onLoop}
        />
        <Chip label="Ẩn phụ đề" icon={icons.close} onPress={onClose} />
      </View>
      {searching && <SubtitleSearch lines={lines} onPick={onPick} onClose={() => setSearching(false)} />}
      {!!notice && <ThemedText type="small" themeColor="textSecondary" style={styles.notice}>{notice}</ThemedText>}
      <FlatList
        ref={list}
        data={lines}
        keyExtractor={(line, index) => `${line.start}-${index}`}
        contentContainerStyle={styles.list}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        onScrollToIndexFailed={({ index, averageItemLength }) =>
          list.current?.scrollToOffset({ offset: index * averageItemLength, animated: true })}
        renderItem={({ item, index }) => renderLine(item, index)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, marginHorizontal: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 6, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { flex: 1 },
  notice: { paddingHorizontal: 12, paddingTop: 8 },
  list: { padding: 6 },
});
