import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { studySymbol } from '@/components/ui/study-icon';
import { pronunciationFeedback } from '@/features/practice/services/pronunciation-feedback';
import { Chip, shadowingGreen, shadowingGreenWash } from '@/features/youtube/components/controls';
import { formatTime } from '@/features/youtube/utils/youtube';
import type { CaptionLine, PronunciationResult } from '@/integrations/ai/ai-client';

const icons = {
  play: studySymbol('play.fill', 'play_arrow'),
  record: studySymbol('mic.fill', 'mic'),
  stop: studySymbol('stop.fill', 'stop'),
};

type Props = {
  line: CaptionLine;
  index: number;
  active: boolean;
  selected: boolean;
  /** Part of the A–B repeat range. */
  looped: boolean;
  showTranslation: boolean;
  score?: PronunciationResult;
  isRecording: boolean;
  busy: boolean;
  message: string;
  onPlay: (index: number) => void;
  onRecord: (index: number) => void;
  onStop: () => void;
};

/** One line of the subtitle list. Tapping plays it; the selected line offers replay and recording. */
export const CaptionRow = memo(function CaptionRow({
  line, index, active, selected, looped, showTranslation, score, isRecording, busy, message, onPlay, onRecord, onStop,
}: Props) {
  const feedback = score ? pronunciationFeedback(score) : [];

  return (
    <View style={[styles.row, active && styles.active, looped && styles.looped]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Phát câu ${index + 1}, ${formatTime(line.start)}: ${line.text}`}
        accessibilityState={{ selected: active }}
        onPress={() => onPlay(index)}>
        <ThemedText style={styles.text}>{line.text}</ThemedText>
        {showTranslation && !!line.translation && (
          <ThemedText type="small" themeColor="textSecondary">{line.translation}</ThemedText>
        )}
        {score && <ThemedText type="smallBold" style={styles.score}>{Math.round(score.scores.overall)}/100</ThemedText>}
      </Pressable>
      {selected && (
        <View style={styles.practice}>
          <View style={styles.buttons}>
            <Chip label="Nghe lại đoạn này" text="Nghe lại" icon={icons.play} disabled={isRecording || busy} onPress={() => onPlay(index)} />
            <Chip
              label={isRecording ? 'Dừng ghi âm' : 'Ghi âm đọc theo'}
              text={isRecording ? 'Dừng ghi âm' : busy ? 'Đang chấm…' : 'Ghi âm'}
              icon={isRecording ? icons.stop : icons.record}
              selected
              disabled={busy}
              onPress={() => (isRecording ? onStop() : onRecord(index))}
            />
          </View>
          {!!message && <ThemedText accessibilityLiveRegion="polite">{message}</ThemedText>}
          {score && (
            <View accessibilityLiveRegion="polite" style={styles.result}>
              <ThemedText type="smallBold">Điểm phát âm: {Math.round(score.scores.overall)}/100</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">Máy nghe được: {score.recognizedText || '—'}</ThemedText>
              {feedback.map((item, position) => (
                <ThemedText type="small" key={`${item.word}-${position}`}>
                  {item.word}: {item.notes.join(' ') || (item.missed ? 'Không nghe thấy.' : 'Đọc chưa chuẩn.')}
                </ThemedText>
              ))}
              {feedback.length === 0 && <ThemedText type="small">Không phát hiện lỗi.</ThemedText>}
            </View>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 8, borderLeftWidth: 3, borderLeftColor: 'transparent' },
  active: { backgroundColor: shadowingGreenWash },
  looped: { borderLeftColor: shadowingGreen },
  text: { fontSize: 16, lineHeight: 24 },
  score: { color: shadowingGreen },
  practice: { gap: 8 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  result: { gap: 4 },
});
