import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { shadowingGreen } from '@/features/youtube/components/controls';
import { PitchLine } from '@/features/youtube/components/pitch-line';
import { useAccent, useFurigana } from '@/features/youtube/hooks/use-youtube';
import { highlightedLengths, type TextPart } from '@/features/youtube/utils/highlight';
import { toWords, type LookupWord, type Word } from '@/features/youtube/utils/subtitles';
import type { CaptionLine } from '@/integrations/ai/ai-client';

/** The current line in large type: one underlined block per word, marked yellow as far as it has been spoken. */
export function SubtitleStage({ line, progress, showFurigana, showTranslation, showAccent, translated, onWord }: {
  line: CaptionLine;
  /** Fraction of the line already spoken. */
  progress: number;
  showFurigana: boolean;
  showTranslation: boolean;
  showAccent: boolean;
  onWord: (word: LookupWord) => void;
  /** Whether the video has any translation at all. */
  translated: boolean;
}) {
  const analysis = useFurigana(line.text, true);
  const accent = useAccent(line.text, showAccent);
  const words: Word[] = analysis.data
    ? toWords(analysis.data.tokens)
    : [{ parts: [], trailing: [{ text: line.text, reading: null }] }];
  const flat = words.flatMap((word) => [...word.parts, ...word.trailing]);
  const reached = highlightedLengths(flat, progress);
  const lengthOf = (part: TextPart) => reached[flat.indexOf(part)] ?? 0;
  const renderPart = (part: TextPart, key: number) => (
    <View key={key} style={styles.part}>
      {showFurigana && (
        <ThemedText style={styles.reading} themeColor="textSecondary">
          {part.reading && part.reading !== part.text ? part.reading : ' '}
        </ThemedText>
      )}
      <ThemedText style={styles.base}>
        {lengthOf(part) > 0 && <ThemedText style={[styles.base, styles.spoken]}>{part.text.slice(0, lengthOf(part))}</ThemedText>}
        {part.text.slice(lengthOf(part))}
      </ThemedText>
    </View>
  );

  return (
    <ScrollView style={[styles.stage, showAccent && styles.tall]} contentContainerStyle={styles.content}>
      <View style={styles.words}>
        {words.map((word, index) => (
          <View key={index} style={styles.word}>
            {word.parts.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Tra từ ${word.parts.map((part) => part.text).join('')}`}
                disabled={!word.lookup}
                onPress={() => word.lookup && onWord(word.lookup)}
                style={({ pressed }) => [styles.word, styles.underlined, pressed && styles.pressed]}>
                {word.parts.map(renderPart)}
              </Pressable>
            )}
            {word.trailing.length > 0 && <View style={[styles.word, styles.trailing]}>{word.trailing.map(renderPart)}</View>}
          </View>
        ))}
      </View>
      {showAccent && accent.data && <PitchLine phrases={accent.data.phrases} />}
      {showAccent && accent.isError && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>Chưa lấy được âm nhấn.</ThemedText>
      )}
      {showTranslation && !!line.translation && <ThemedText style={styles.translation}>{line.translation}</ThemedText>}
      {!translated && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          Video này không có phụ đề tiếng Việt.
        </ThemedText>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  stage: { height: 164, flexGrow: 0 },
  tall: { height: 212 },
  pressed: { opacity: 0.55 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  words: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-end', columnGap: 4, rowGap: 4 },
  word: { flexDirection: 'row', alignItems: 'flex-end' },
  underlined: { borderBottomWidth: 2, borderBottomColor: shadowingGreen },
  // Level with the underlined words.
  trailing: { marginBottom: 2 },
  part: { alignItems: 'center' },
  reading: { fontSize: 11, lineHeight: 14 },
  base: { fontSize: 21, lineHeight: 30, fontWeight: '600' },
  spoken: { backgroundColor: '#FFD84D', color: '#1A1A1A' },
  translation: { fontSize: 15, lineHeight: 22, textAlign: 'center', fontWeight: '500' },
  centered: { textAlign: 'center' },
});
