import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { studySymbol } from '@/components/ui/study-icon';
import { Chip } from '@/features/youtube/components/controls';
import { searchLines } from '@/features/youtube/utils/subtitles';
import { formatTime } from '@/features/youtube/utils/youtube';
import type { CaptionLine } from '@/integrations/ai/ai-client';

const closeIcon = studySymbol('xmark', 'close');

/** Full-screen search: on a phone the keyboard leaves no room for results beside the video. */
export function SubtitleSearch({ lines, onPick, onClose }: {
  lines: CaptionLine[];
  onPick: (index: number) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const palette = useLearnerPalette();
  const [query, setQuery] = useState('');
  const found = searchLines(lines, query);

  return (
    <Modal animationType="fade" onRequestClose={onClose}>
      <ThemedView style={[styles.screen, { paddingTop: insets.top + 8 }]}>
        <View style={styles.header}>
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm tiếng Nhật hoặc tiếng Việt"
            placeholderTextColor={palette.dark ? '#8B8F99' : '#7A8294'}
            accessibilityLabel="Từ cần tìm trong phụ đề"
            style={[styles.input, { color: palette.text, borderColor: palette.border }]}
          />
          <Chip label="Đóng tìm kiếm" icon={closeIcon} onPress={onClose} />
        </View>
        <FlatList
          data={found}
          keyExtractor={(index) => String(index)}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onPick(item);
              }}
              style={({ pressed }) => [styles.result, { borderColor: palette.border }, pressed && styles.pressed]}>
              <ThemedText type="small" themeColor="textSecondary">{formatTime(lines[item].start)}</ThemedText>
              <ThemedText style={styles.text}>{lines[item].text}</ThemedText>
              {!!lines[item].translation && <ThemedText type="small" themeColor="textSecondary">{lines[item].translation}</ThemedText>}
            </Pressable>
          )}
          ListEmptyComponent={<ThemedText type="small">Không tìm thấy câu nào.</ThemedText>}
        />
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  input: { flex: 1, minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 12, fontSize: 16 },
  // The extra space lets the last results scroll above the keyboard.
  list: { paddingHorizontal: 12, paddingBottom: 360, gap: 8 },
  result: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12 },
  text: { fontSize: 16, lineHeight: 24 },
  pressed: { opacity: 0.7 },
});
