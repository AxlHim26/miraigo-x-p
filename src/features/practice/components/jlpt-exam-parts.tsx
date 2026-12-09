import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { JlptButton, ProgressTrack, Txt } from '@/features/practice/components/jlpt-ui';
import { RubyText, TextTools } from '@/features/practice/components/ruby-text';
import { AMBER, ON_AMBER, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import { stripRuby } from '@/features/practice/utils/ruby';

const WARNING_SECONDS = 5 * 60;

/** Seconds as m:ss, or h:mm:ss for an hour or more. */
export function formatClock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** The clock as a pill on the navy bar: the open section's time, amber in the last five minutes. */
export function ExamTimer({ sectionLeft, left }: { sectionLeft?: number; left: number }) {
  const shown = sectionLeft ?? left;
  const urgent = shown <= WARNING_SECONDS;
  return (
    <View accessible accessibilityLabel={`Còn lại ${formatClock(shown)}${sectionLeft !== undefined ? `, cả bài còn ${formatClock(left)}` : ''}`}
      style={[styles.timer, { backgroundColor: urgent ? AMBER : 'rgba(255,255,255,0.14)' }]}>
      <Txt size={16} weight="800" style={[styles.numerals, { color: urgent ? ON_AMBER : '#FFFFFF' }]}>⏱ {formatClock(shown)}</Txt>
    </View>
  );
}

/** Which part and question the learner is on, with a progress bar beneath. */
export function QuestionHeader({ sectionTitle, answered, flagged, current, total }: {
  sectionTitle: string; answered: readonly boolean[]; flagged: readonly boolean[]; current: number; total: number;
}) {
  const t = useJlptTheme();
  const done = answered.filter(Boolean).length;
  return (
    <View style={[styles.header, { backgroundColor: t.surface, borderBottomColor: t.rule }]}>
      <View style={styles.headerRow}>
        <Txt size={15} weight="800" style={styles.headerTitle} numberOfLines={2}>{sectionTitle}</Txt>
        <Txt size={13} color="soft" weight="600">Câu {current + 1}/{total} · đã làm {done}{flagged.some(Boolean) ? ` · ⚑ ${flagged.filter(Boolean).length}` : ''}</Txt>
      </View>
      <ProgressTrack value={current + 1} max={total} label={`Đang ở câu ${current + 1} trên ${total}`} />
    </View>
  );
}

/** The reading passage in a warm rounded card, with the reading tools above it. */
export function PassageBlock({ text }: { text?: string | null }) {
  const t = useJlptTheme();
  return (
    <View style={[styles.passage, { backgroundColor: t.paper, borderColor: t.paperRule }]}>
      <TextTools />
      {text ? <RubyText text={text} style={styles.passageText} /> : null}
    </View>
  );
}

/** 問 18 and the question. */
export function QuestionStem({ number, prompt }: { number: number; prompt: string }) {
  return (
    <View style={styles.stem}>
      <Txt size={13} weight="800" color="accent">問{number}</Txt>
      <RubyText text={prompt} style={styles.promptText} />
    </View>
  );
}

/** An answer as a rounded card: a numbered circle, then the text. Chosen: blue border, tinted fill, ticked circle. */
export function OptionRow({ optionKey, text, selected, disabled, struck, onPress, onLongPress }: {
  optionKey: string;
  index?: number;
  text: string;
  selected: boolean;
  disabled?: boolean;
  /** Ruled out by the learner (long press); purely a visual aid, never sent to the server. */
  struck?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const t = useJlptTheme();
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={`${optionKey}. ${stripRuby(text)}${struck ? ', đã loại trừ' : ''}`} accessibilityState={{ selected, disabled }}
      accessibilityHint="Chạm giữ để loại trừ đáp án" disabled={disabled} onPress={onPress} onLongPress={onLongPress}
      style={({ pressed }) => [styles.option, { backgroundColor: selected ? t.surfaceAlt : t.surface, borderColor: selected ? t.accent : t.rule, borderWidth: selected ? 2 : 1 }, pressed && !disabled && { opacity: 0.7 }]}>
      <View style={[styles.circle, { backgroundColor: selected ? t.accent : 'transparent', borderColor: selected ? t.accent : t.rule }]}>
        <Txt size={15} weight="800" style={{ color: selected ? t.onAccent : t.soft }}>{selected ? '✓' : optionKey}</Txt>
      </View>
      <View style={[styles.optionText, struck && { opacity: 0.35 }]}>
        <RubyText text={text} style={styles.optionTextStyle} />
        {struck && <View style={[styles.strike, { backgroundColor: t.ink }]} />}
      </View>
      {selected ? <Txt size={12} weight="700" color="accent">Đã chọn</Txt> : null}
    </Pressable>
  );
}

/** Kept at the bottom: previous, flag, the list of questions, and next as the one solid control. */
export function ExamBottomBar({ onPrev, onNext, onFlag, onList, canPrev, canNext, flagged, position, disabled }: {
  onPrev: () => void; onNext: () => void; onFlag: () => void; onList: () => void;
  canPrev: boolean; canNext: boolean; flagged: boolean; position: string; disabled?: boolean;
}) {
  const t = useJlptTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bottom, { backgroundColor: t.surface, borderTopColor: t.rule, paddingBottom: Math.max(12, insets.bottom) }]}>
      <TextControl label="← Trước" accessibilityLabel="Câu trước" disabled={!canPrev || disabled} onPress={onPrev} />
      <TextControl label={flagged ? '⚑ Bỏ dấu' : '⚑ Đánh dấu'} accessibilityLabel={flagged ? 'Bỏ đánh dấu' : 'Đánh dấu câu'} active={flagged} onPress={onFlag} />
      <TextControl label={`☰ ${position}`} accessibilityLabel={`Danh sách câu, đang ở ${position}`} onPress={onList} />
      <JlptButton solid label="Sau →" disabled={!canNext || disabled} onPress={onNext} style={styles.next} />
    </View>
  );
}

export function TextControl({ label, accessibilityLabel, onPress, disabled, active }: {
  label: string; accessibilityLabel: string; onPress: () => void; disabled?: boolean; active?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled, selected: active }} disabled={disabled} onPress={onPress}
      hitSlop={6} style={[styles.control, disabled && { opacity: 0.3 }]}>
      <Txt size={14} weight="700" color={active ? 'accent' : 'soft'} numberOfLines={1}>{label}</Txt>
    </Pressable>
  );
}

/** One rounded cell per question for the sheet: filled when answered, amber border when current. */
export function QuestionGrid({ answered, flagged, current, onSelect }: {
  answered: readonly boolean[]; flagged: readonly boolean[]; current: number; onSelect: (index: number) => void;
}) {
  const t = useJlptTheme();
  return (
    <View style={styles.grid}>
      {answered.map((done, index) => (
        <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Câu ${index + 1}, ${done ? 'đã trả lời' : 'chưa trả lời'}${flagged[index] ? ', đã đánh dấu' : ''}`}
          accessibilityState={{ selected: index === current }} onPress={() => onSelect(index)}
          style={[styles.cell, { backgroundColor: done ? t.accent : t.surface, borderColor: index === current ? AMBER : done ? t.accent : t.rule, borderWidth: index === current ? 3 : 1 }]}>
          <Txt size={16} weight="700" style={{ color: done ? t.onAccent : t.ink }}>{index + 1}</Txt>
          {flagged[index] && <View style={[styles.cellFlag, { backgroundColor: AMBER }]} />}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  timer: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  numerals: { fontVariant: ['tabular-nums'] },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' },
  headerTitle: { flexShrink: 1 },
  passage: { gap: 10, borderRadius: 16, borderWidth: 1, padding: 16 },
  passageText: { fontSize: 16, lineHeight: 32 },
  stem: { gap: 4 },
  promptText: { fontSize: 18, lineHeight: 34, fontWeight: '700' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, minHeight: 60 },
  circle: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, minWidth: 0, justifyContent: 'center' },
  optionTextStyle: { fontSize: 17, lineHeight: 32 },
  strike: { position: 'absolute', left: 0, right: 0, top: '50%', height: 1.5 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  control: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 4, flexShrink: 1 },
  next: { marginLeft: 'auto', minWidth: 96 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cellFlag: { position: 'absolute', top: 3, right: 3, width: 8, height: 8, borderRadius: 4 },
});
