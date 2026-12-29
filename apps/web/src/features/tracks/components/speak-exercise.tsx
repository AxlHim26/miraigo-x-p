import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { StudyPanel, StudyText } from '@/components/ui/study-screen';
import { pronunciationFeedback } from '@/features/practice/services/pronunciation-feedback';
import { Button, green, red, Tag, trackIcons, useTrackColors } from '@/features/tracks/components/parts';
import { PASS_SCORE } from '@/features/tracks/data/practice';
import type { Item } from '@/features/tracks/data/types';
import { useLineRecorder } from '@/features/youtube/hooks/use-line-recorder';
import type { PronunciationResult } from '@/integrations/ai/ai-client';
import { useStudySpeech } from '@/shared/hooks/use-study-speech';

/** Read a word (or a grammar example) aloud and have the AI platform score it. */
export function SpeakExercise({ item, answered, onScore, onPrevious, onNext }: {
  item: Item;
  answered: boolean;
  onScore: (score: number, passed: boolean) => void;
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const colors = useTrackColors();
  // Words are read on their own; a grammar pattern is practised through its example sentence.
  const text = item.reading ? item.term : item.example;
  const [translate, setTranslate] = useState(true);
  const [phonetic, setPhonetic] = useState(false);
  const [slow, setSlow] = useState(false);
  const speech = useStudySpeech([text]);
  const recorder = useLineRecorder((_line, result) => {
    const score = Math.round(result.scores.overall);
    onScore(score, score >= PASS_SCORE);
  });
  const result = recorder.scores[0];

  return (
    <>
      <StudyPanel style={styles.column}>
        <View style={styles.row}>
          <Tag text="Phát âm" highlight />
          <Text style={[styles.small, { color: colors.secondary }]}>Đạt {PASS_SCORE}+ để qua</Text>
        </View>
        <Text selectable style={[item.reading ? styles.term : styles.sentence, { color: colors.title }]}>{text}</Text>
        {phonetic && !!item.reading && <Text style={[styles.phonetic, { color: colors.secondary }]}>{item.reading} · {item.romaji}</Text>}
        {translate && <Text style={[styles.meaning, { color: colors.text, backgroundColor: colors.iconFill }]}>{item.reading ? item.meaning : item.exampleVi}</Text>}
        <View style={styles.row}>
          <Button outline label="Dịch" accessibilityLabel={translate ? 'Ẩn bản dịch' : 'Hiện bản dịch'} onPress={() => setTranslate((value) => !value)} />
          {!!item.reading && <Button outline label="Phiên âm" onPress={() => setPhonetic((value) => !value)} />}
          <Button outline label={slow ? '0.7×' : '1×'} accessibilityLabel={`Tốc độ đọc mẫu ${slow ? 'chậm' : 'thường'}, chạm để đổi`}
            onPress={() => setSlow((value) => !value)} />
        </View>
      </StudyPanel>
      <View style={styles.row}>
        <Button label={recorder.isRecording ? 'Dừng ghi âm' : recorder.busy ? 'Đang chấm…' : 'Kiểm tra phát âm'}
          tone={recorder.isRecording ? red : green}
          icon={recorder.isRecording ? trackIcons.stop : trackIcons.mic} disabled={recorder.busy || (answered && !recorder.isRecording)}
          onPress={() => {
            speech.stop();
            if (recorder.isRecording) void recorder.stop();
            else void recorder.start(0, text);
          }} />
      </View>
      <View style={styles.row}>
        <Button outline label="Nghe mẫu" icon={trackIcons.speaker} disabled={recorder.isRecording || recorder.busy}
          onPress={() => void speech.play(0, { rate: slow ? 0.7 : 1 })} />
        <Button outline label="Trước" disabled={!onPrevious || recorder.isRecording || recorder.busy} onPress={() => onPrevious?.()} />
        <Button outline label="Tiếp" disabled={!onNext || recorder.isRecording || recorder.busy} onPress={() => onNext?.()} />
      </View>
      {!!recorder.message && <StudyText>{recorder.message}</StudyText>}
      {speech.failed && <StudyText>Thiết bị chưa phát được giọng tiếng Nhật.</StudyText>}
      {result && <Result result={result} />}
    </>
  );
}

function Result({ result }: { result: PronunciationResult }) {
  const colors = useTrackColors();
  const score = Math.round(result.scores.overall);
  const tone = score >= PASS_SCORE ? green : red;
  const figures = [
    { label: 'Độ chính xác', value: `${Math.round(result.scores.accuracy)}` },
    { label: 'Độ hoàn thiện', value: `${Math.round(result.scores.completeness)}` },
  ];
  const feedback = pronunciationFeedback(result);
  return (
    <StudyPanel style={styles.column}>
      <View accessibilityLiveRegion="polite" style={[styles.score, { borderColor: tone }]}>
        <Text style={[styles.heading, { color: colors.title }]}>Điểm phát âm</Text>
        <Text style={[styles.big, { color: tone }]}>{score}</Text>
      </View>
      <View style={styles.row}>
        {figures.map((figure) => (
          <View key={figure.label} style={[styles.figure, { borderColor: colors.border }]}>
            <Text style={[styles.small, { color: colors.secondary }]}>{figure.label}</Text>
            <Text style={[styles.heading, { color: tone }]}>{figure.value}</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.small, { color: colors.secondary }]}>Máy nghe được: {result.recognizedText || '—'}</Text>
      {feedback.map((entry, position) => (
        <Text key={`${entry.word}-${position}`} style={[styles.small, { color: colors.text }]}>
          {entry.word}: {entry.notes.join(' ') || (entry.missed ? 'Không nghe thấy.' : 'Đọc chưa chuẩn.')}
        </Text>
      ))}
    </StudyPanel>
  );
}

const styles = StyleSheet.create({
  column: { flexDirection: 'column', alignItems: 'stretch', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: { fontSize: 12, fontWeight: '500' },
  term: { fontSize: 34, fontWeight: '800' },
  sentence: { fontSize: 22, lineHeight: 32, fontWeight: '700' },
  phonetic: { fontSize: 15 },
  meaning: { borderRadius: 10, padding: 10, fontSize: 15, overflow: 'hidden' },
  score: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1.5, borderRadius: 14, padding: 14 },
  heading: { fontSize: 16, fontWeight: '800' },
  big: { fontSize: 40, fontWeight: '800' },
  figure: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 10, gap: 2 },
});
