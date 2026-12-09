import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { RubyText } from '@/features/practice/components/ruby-text';
import { stripRuby } from '@/features/practice/utils/ruby';

/** Seconds as m:ss, or h:mm:ss for an hour or more. */
export function formatClock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

const NAVY = '#1E293B';
const AMBER = '#F59E0B';

/** The dark exam bar: what is being sat, the clocks, and where the learner is in the section. */
export function ExamHeader({ title, level, sectionTitle, left, sectionLeft, index, total, answered, flagged }: {
  title: string; level: string; sectionTitle: string; left: number; sectionLeft: number;
  index: number; total: number; answered: number; flagged: number;
}) {
  const urgent = sectionLeft <= WARNING_SECONDS;
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <View style={styles.headerTitle}>
          <ThemedText type="smallBold" style={styles.onNavy} numberOfLines={2}>{title}</ThemedText>
          <View style={styles.levelBadge}><ThemedText type="smallBold" style={styles.onNavy}>{level}</ThemedText></View>
        </View>
        <View accessible accessibilityLabel={`Phần này còn ${formatClock(sectionLeft)}, cả bài còn ${formatClock(left)}`} style={[styles.timer, urgent && { borderColor: AMBER }]}>
          <ThemedText style={[styles.timerValue, { color: urgent ? AMBER : '#FFFFFF' }]}>{formatClock(sectionLeft)}</ThemedText>
          <ThemedText type="small" style={styles.mutedOnNavy}>Cả bài {formatClock(left)}</ThemedText>
        </View>
      </View>
      <View style={styles.headerMeta}>
        <ThemedText type="smallBold" style={[styles.onNavy, styles.sectionName]} numberOfLines={1}>{sectionTitle}</ThemedText>
        <ThemedText type="small" style={styles.mutedOnNavy}>Câu {index + 1} / {total} · đã làm {answered}{flagged > 0 ? ` · 🚩 ${flagged}` : ''}</ThemedText>
      </View>
      <View style={styles.headerTrack}><View style={[styles.headerFill, { width: `${total > 0 ? (answered / total) * 100 : 0}%` }]} /></View>
    </View>
  );
}

const WARNING_SECONDS = 5 * 60;

/** The time left for the whole exam and for the open section; the section turns red in its last five minutes. */
export function ExamClock({ left, sectionLeft }: { left: number; sectionLeft?: number }) {
  const palette = useLearnerPalette();
  const urgent = sectionLeft !== undefined && sectionLeft <= WARNING_SECONDS;
  return (
    <View style={styles.clock}>
      <Chip label="Cả bài" value={formatClock(left)} />
      {sectionLeft !== undefined && (
        <Chip label="Phần này" value={formatClock(sectionLeft)} color={urgent ? palette.danger : undefined} bordered={urgent} />
      )}
    </View>
  );
}

function Chip({ label, value, color, bordered }: { label: string; value: string; color?: string; bordered?: boolean }) {
  const palette = useLearnerPalette();
  return (
    <View accessible accessibilityLabel={`${label}: còn ${value}`}
      style={[styles.chip, { backgroundColor: palette.surface, borderColor: bordered && color ? color : palette.border }]}>
      <ThemedText type="small" themeColor="textSecondary">{label}</ThemedText>
      <ThemedText type="smallBold" style={[styles.clockValue, color ? { color } : undefined]}>{value}</ThemedText>
    </View>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const palette = useLearnerPalette();
  const share = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }}
      style={[styles.track, { backgroundColor: palette.selection }]}>
      <View style={[styles.fill, { backgroundColor: palette.accentText, width: `${share * 100}%` }]} />
    </View>
  );
}

/** One chip per question: answered ones are filled, flagged ones carry a mark, the current one is outlined. */
export function QuestionPalette({ answered, flagged, current, onSelect }: {
  answered: readonly boolean[];
  flagged: readonly boolean[];
  current: number;
  onSelect: (index: number) => void;
}) {
  const palette = useLearnerPalette();
  return (
    <View style={styles.palette}>
      {answered.map((done, index) => {
        const active = index === current;
        const state = [done ? 'đã trả lời' : 'chưa trả lời', flagged[index] ? 'đã đánh dấu' : ''].filter(Boolean).join(', ');
        return (
          <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Câu ${index + 1}, ${state}`} accessibilityState={{ selected: active }}
            onPress={() => onSelect(index)}
            style={[styles.cell, {
              backgroundColor: done ? palette.accentText : palette.surface,
              borderColor: active ? palette.accentText : palette.border,
              borderWidth: active ? 2 : StyleSheet.hairlineWidth,
            }]}>
            <ThemedText type="smallBold" style={{ color: done ? palette.background : palette.text }}>{index + 1}</ThemedText>
            {flagged[index] && <View style={[styles.flag, { backgroundColor: palette.danger }]} />}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The reading passage, set apart from the question so it is not mistaken for part of it. */
export function PassageBox({ text }: { text: string }) {
  const palette = useLearnerPalette();
  return (
    <View style={[styles.passage, { backgroundColor: palette.hero, borderLeftColor: palette.accentText }]}>
      <RubyText text={text} style={styles.passageText} />
    </View>
  );
}

/** An answer choice: the whole card is the target, and the chosen one is marked by colour and by its badge. */
export function OptionCard({ optionKey, text, selected, disabled, struck, onPress, onLongPress }: {
  optionKey: string;
  text: string;
  selected: boolean;
  disabled?: boolean;
  /** Ruled out by the learner (long press); purely a visual aid, never sent to the server. */
  struck?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const palette = useLearnerPalette();
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={`${optionKey}. ${stripRuby(text)}${struck ? ', đã loại trừ' : ''}`} accessibilityState={{ selected, disabled }}
      accessibilityHint="Chạm giữ để loại trừ đáp án" disabled={disabled} onPress={onPress} onLongPress={onLongPress}
      style={({ pressed }) => [styles.option, {
        backgroundColor: selected ? palette.selection : palette.surface,
        borderColor: selected ? palette.accentText : palette.border,
        borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
      }, pressed && !disabled && styles.pressed]}>
      <View style={[styles.badge, { backgroundColor: selected ? palette.accentText : 'transparent', borderColor: selected ? palette.accentText : palette.border }]}>
        <ThemedText type="smallBold" style={{ color: selected ? palette.background : palette.text }}>{optionKey}</ThemedText>
      </View>
      <View style={styles.optionBody}>
        <View style={struck ? styles.struck : undefined}><RubyText text={text} style={styles.optionText} /></View>
        {selected && <ThemedText type="small" style={{ color: palette.accentText }}>✓ Đã chọn</ThemedText>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: NAVY, borderRadius: 18, padding: 14, gap: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { flex: 1, minWidth: 0, gap: 6, alignItems: 'flex-start' },
  levelBadge: { backgroundColor: '#334155', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  onNavy: { color: '#FFFFFF' },
  mutedOnNavy: { color: '#CBD5E1' },
  timer: { alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: '#475569', backgroundColor: '#0F172A', paddingHorizontal: 12, paddingVertical: 6 },
  timerValue: { fontSize: 24, lineHeight: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  headerMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  sectionName: { flexShrink: 1 },
  headerTrack: { height: 6, borderRadius: 3, backgroundColor: '#475569', overflow: 'hidden' },
  headerFill: { height: '100%', borderRadius: 3, backgroundColor: '#3B82F6' },
  clock: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 8 },
  clockValue: { fontVariant: ['tabular-nums'], fontSize: 16 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  flag: { position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: 4 },
  passage: { borderLeftWidth: 4, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 },
  passageText: { fontSize: 16, lineHeight: 34 },
  option: { minHeight: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  badge: { width: 32, height: 32, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  optionBody: { flex: 1, minWidth: 0, gap: 2 },
  optionText: { fontSize: 17, lineHeight: 34 },
  struck: { textDecorationLine: 'line-through', opacity: 0.45 },
  pressed: { opacity: 0.7 },
});
