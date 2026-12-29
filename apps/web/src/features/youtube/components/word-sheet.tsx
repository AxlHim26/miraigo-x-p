import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Speech from 'expo-speech';
import { useEffect } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { LearnerControl, useLearnerPalette } from '@/components/ui/learner-glass';
import { studySymbol } from '@/components/ui/study-icon';
import { setsKey } from '@/features/vocabulary/services/vocabulary-sets-service';
import { Chip } from '@/features/youtube/components/controls';
import { PitchLine } from '@/features/youtube/components/pitch-line';
import { useAccent, useDictionary } from '@/features/youtube/hooks/use-youtube';
import { cardMeaning, savedWordsTitle, saveWordFromVideo } from '@/features/youtube/services/save-word';
import type { LookupWord } from '@/features/youtube/utils/subtitles';
import { posName, sinoVietnamese } from '@/features/youtube/utils/word-info';
import { JAPANESE_SPEECH_LANGUAGE } from '@/shared/utils/japanese-speech';

const closeIcon = studySymbol('xmark', 'close');
const speakIcon = studySymbol('speaker.wave.2', 'volume_up');

/** Meaning, reading and pitch accent of the word tapped in a subtitle. */
export function WordSheet({ word, example, translation, onClose }: {
  word: LookupWord;
  /** The caption line the word was tapped in. */
  example: string;
  translation?: string | null;
  onClose: () => void;
}) {
  const palette = useLearnerPalette();
  const dictionary = useDictionary(word.lemma);
  const accent = useAccent(word.lemma);
  const han = sinoVietnamese(word.lemma);
  useEffect(() => () => { void Speech.stop().catch(() => undefined); }, []);
  const entry = dictionary.data?.entries[0];
  const nothing = dictionary.data && !entry && dictionary.data.vietnamese.length === 0;
  const queryClient = useQueryClient();
  const meaning = cardMeaning(dictionary.data?.vietnamese.map((item) => item.gloss) ?? [], han.reading, entry?.senses[0]?.gloss ?? []);
  const save = useMutation({
    mutationFn: () => saveWordFromVideo({
      japanese: word.lemma,
      reading: dictionary.data!.reading || word.lemma,
      meaning,
      example,
      exampleMeaning: translation ?? undefined,
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: setsKey }),
  });

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: palette.dark ? '#171C26' : '#FFFFFF' }]}>
          <View style={styles.header}>
            <View style={styles.title}>
              <ThemedText style={styles.term}>{word.lemma}</ThemedText>
              <ThemedText themeColor="textSecondary">
                {[dictionary.data?.reading, posName(word.pos), word.surface !== word.lemma ? `trong câu: ${word.surface}` : '']
                  .filter(Boolean).join(' · ')}
              </ThemedText>
            </View>
            <Chip label="Nghe phát âm" icon={speakIcon}
              onPress={() => Speech.speak(word.lemma, { language: JAPANESE_SPEECH_LANGUAGE })} />
            <Chip label="Đóng" icon={closeIcon} onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            {accent.data && <PitchLine phrases={accent.data.phrases} size={18} />}
            {dictionary.isPending && <ActivityIndicator />}
            {dictionary.isError && <ThemedText>Không tra được từ. Kiểm tra máy chủ AI và từ điển rồi thử lại.</ThemedText>}
            {!!dictionary.data?.vietnamese.length && (
              <Section title="Nghĩa tiếng Việt">
                {dictionary.data.vietnamese.map((item, index) => <ThemedText key={index}>{`• ${item.gloss}`}</ThemedText>)}
              </Section>
            )}
            {(han.reading || han.kanji.length > 0) && (
              <Section title={han.reading ? `Âm Hán Việt: ${han.reading}` : 'Chữ Hán'}>
                {han.kanji.map((item, index) => (
                  <ThemedText key={index}>{`${item.glyph}  ${item.reading} · ${item.meaning}`}</ThemedText>
                ))}
              </Section>
            )}
            {entry && (
              <Section title="Nghĩa tiếng Anh (JMdict)">
                {entry.senses.map((sense, index) => (
                  <ThemedText key={index}>{`${index + 1}. ${sense.gloss.join('; ')}`}</ThemedText>
                ))}
              </Section>
            )}
            {nothing && <ThemedText>Từ điển chưa có từ này.</ThemedText>}
            {dictionary.data && !nothing && (
              save.data ? (
                <ThemedText accessibilityLiveRegion="polite" type="smallBold">
                  {save.data === 'saved' ? `Đã lưu vào bộ “${savedWordsTitle}”.` : `Từ này đã có trong bộ “${savedWordsTitle}”.`}
                </ThemedText>
              ) : (
                <LearnerControl label={save.isPending ? 'Đang lưu…' : 'Lưu vào flashcard'} tone="accent"
                  disabled={save.isPending} onPress={() => save.mutate()} />
              )
            )}
            {save.isError && <ThemedText accessibilityLiveRegion="polite">Chưa lưu được. Hãy thử lại.</ThemedText>}
            {dictionary.data && (
              <ThemedText type="small" themeColor="textSecondary">
                {`Nguồn: ${dictionary.data.attribution}. Âm nhấn do máy ước lượng.`}
              </ThemedText>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '70%', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 18, paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  term: { fontSize: 26, lineHeight: 34, fontWeight: '700' },
  body: { gap: 14, paddingVertical: 14 },
  section: { gap: 4 },
});
