import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InkButton, TickBar, Txt } from '@/features/practice/components/jlpt-ui';
import { RubyText, TextTools } from '@/features/practice/components/ruby-text';
import { CIRCLED, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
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

/** The clock, in large serif numerals: the open section's time, and the whole exam's beneath it. It turns vermilion in the last five minutes. */
export function ExamTimer({ sectionLeft, left }: { sectionLeft?: number; left: number }) {
  const shown = sectionLeft ?? left;
  const urgent = shown <= WARNING_SECONDS;
  return (
    <View accessible accessibilityLabel={`Còn lại ${formatClock(shown)}${sectionLeft !== undefined ? `, cả bài còn ${formatClock(left)}` : ''}`} style={styles.timer}>
      <Txt serif size={28} weight="700" color={urgent ? 'shu' : 'ink'} style={styles.numerals}>{formatClock(shown)}</Txt>
      <Txt size={11} color="soft" weight="600">{sectionLeft !== undefined ? `CẢ BÀI ${formatClock(left)}` : 'CÒN LẠI'}</Txt>
    </View>
  );
}

/** Which part and question the learner is on, with a tick per question beneath. */
export function QuestionHeader({ sectionTitle, answered, flagged, current, total }: {
  sectionTitle: string; answered: readonly boolean[]; flagged: readonly boolean[]; current: number; total: number;
}) {
  const done = answered.filter(Boolean).length;
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Txt serif size={17} weight="700" style={styles.headerTitle} numberOfLines={2}>{sectionTitle}</Txt>
        <Txt size={13} color="soft" weight="600">Câu {current + 1}/{total} · đã làm {done}{flagged.some(Boolean) ? ` · ⚑ ${flagged.filter(Boolean).length}` : ''}</Txt>
      </View>
      <TickBar answered={answered} current={current} flagged={flagged} />
    </View>
  );
}

/** The reading passage: no box, a margin rule at its left like a quotation in a book, with the reading tools above. */
export function PassageBlock({ text }: { text?: string | null }) {
  const t = useJlptTheme();
  return (
    <View style={styles.passage}>
      <TextTools />
      {text ? (
        <View style={[styles.passageBody, { borderLeftColor: t.ink }]}>
          <RubyText text={text} style={styles.passageText} />
        </View>
      ) : null}
    </View>
  );
}

/** 問 18 and the question: the number large in vermilion, the stem in serif. */
export function QuestionStem({ number, prompt }: { number: number; prompt: string }) {
  return (
    <View style={styles.stem}>
      <Txt serif size={30} weight="800" color="shu" style={styles.stemNo}>問{number}</Txt>
      <View style={styles.stemText}><RubyText text={prompt} style={styles.promptText} /></View>
    </View>
  );
}

/** An answer, printed as on the paper: a circled numeral, then the text, between hairlines. Chosen: the numeral is stamped in vermilion. */
export function OptionRow({ optionKey, index, text, selected, disabled, struck, onPress, onLongPress }: {
  optionKey: string;
  index: number;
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
      style={({ pressed }) => [styles.option, { borderBottomColor: t.rule, backgroundColor: selected ? t.paperDeep : 'transparent' }, pressed && !disabled && { opacity: 0.6 }]}>
      {selected && <View style={[styles.optionMark, { backgroundColor: t.shu }]} />}
      {selected
        ? <View style={[styles.stamp, { backgroundColor: t.shu }]}><Txt serif size={17} weight="800" color="onInk">{optionKey}</Txt></View>
        : <Txt serif size={30} weight="400" style={styles.circled}>{CIRCLED[index] ?? optionKey}</Txt>}
      <View style={[styles.optionText, struck && { opacity: 0.35 }]}>
        <RubyText text={text} style={styles.optionTextStyle} />
        {struck && <View style={[styles.strike, { backgroundColor: t.ink }]} />}
      </View>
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
    <View style={[styles.bottom, { backgroundColor: t.paper, borderTopColor: t.ink, paddingBottom: Math.max(12, insets.bottom) }]}>
      <TextControl label="← Trước" accessibilityLabel="Câu trước" disabled={!canPrev || disabled} onPress={onPrev} />
      <TextControl label={flagged ? '⚑ Bỏ dấu' : '⚑ Đánh dấu'} accessibilityLabel={flagged ? 'Bỏ đánh dấu' : 'Đánh dấu câu'} active={flagged} onPress={onFlag} />
      <TextControl label={`☰ ${position}`} accessibilityLabel={`Danh sách câu, đang ở ${position}`} onPress={onList} />
      <InkButton solid label="Sau →" disabled={!canNext || disabled} onPress={onNext} style={styles.next} />
    </View>
  );
}

export function TextControl({ label, accessibilityLabel, onPress, disabled, active }: {
  label: string; accessibilityLabel: string; onPress: () => void; disabled?: boolean; active?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled, selected: active }} disabled={disabled} onPress={onPress}
      hitSlop={6} style={[styles.control, disabled && { opacity: 0.3 }]}>
      <Txt size={14} weight="700" color={active ? 'shu' : 'ink'} numberOfLines={1}>{label}</Txt>
    </Pressable>
  );
}

/** One chip per question for the sheet: stamped when answered, outlined in vermilion when current. */
export function QuestionGrid({ answered, flagged, current, onSelect }: {
  answered: readonly boolean[]; flagged: readonly boolean[]; current: number; onSelect: (index: number) => void;
}) {
  const t = useJlptTheme();
  return (
    <View style={styles.grid}>
      {answered.map((done, index) => (
        <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Câu ${index + 1}, ${done ? 'đã trả lời' : 'chưa trả lời'}${flagged[index] ? ', đã đánh dấu' : ''}`}
          accessibilityState={{ selected: index === current }} onPress={() => onSelect(index)}
          style={[styles.cell, { backgroundColor: done ? t.ink : 'transparent', borderColor: index === current ? t.shu : t.rule, borderWidth: index === current ? 2.5 : 1 }]}>
          <Txt serif size={17} weight="700" style={{ color: done ? t.onInk : t.ink }}>{index + 1}</Txt>
          {flagged[index] && <View style={[styles.cellFlag, { backgroundColor: t.shu }]} />}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  timer: { alignItems: 'flex-end' },
  numerals: { fontVariant: ['tabular-nums'], lineHeight: 32 },
  header: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 10, gap: 12 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' },
  headerTitle: { flexShrink: 1 },
  passage: { gap: 10 },
  passageBody: { borderLeftWidth: 3, paddingLeft: 16 },
  passageText: { fontSize: 17, lineHeight: 36 },
  stem: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  stemNo: { lineHeight: 42, minWidth: 64 },
  stemText: { flex: 1, minWidth: 0, paddingTop: 2 },
  promptText: { fontSize: 19, lineHeight: 36, fontWeight: '600' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 64 },
  optionMark: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  circled: { width: 38, textAlign: 'center', lineHeight: 40 },
  stamp: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginHorizontal: 2 },
  optionText: { flex: 1, minWidth: 0, justifyContent: 'center' },
  optionTextStyle: { fontSize: 18, lineHeight: 36 },
  strike: { position: 'absolute', left: 0, right: 0, top: '50%', height: 1.5 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 2 },
  control: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 4, flexShrink: 1 },
  next: { marginLeft: 'auto', minWidth: 92 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 48, height: 48, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  cellFlag: { position: 'absolute', top: 3, right: 3, width: 7, height: 7, borderRadius: 4 },
});
