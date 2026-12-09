import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';

/** Seconds as m:ss, or h:mm:ss for an hour or more. */
export function formatClock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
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
      <ThemedText selectable style={styles.passageText}>{text}</ThemedText>
    </View>
  );
}

/** An answer choice: the whole card is the target, and the chosen one is marked by colour and by its badge. */
export function OptionCard({ optionKey, text, selected, disabled, onPress }: {
  optionKey: string;
  text: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const palette = useLearnerPalette();
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={`${optionKey}. ${text}`} accessibilityState={{ selected, disabled }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.option, {
        backgroundColor: selected ? palette.selection : palette.surface,
        borderColor: selected ? palette.accentText : palette.border,
        borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
      }, pressed && !disabled && styles.pressed]}>
      <View style={[styles.badge, { backgroundColor: selected ? palette.accentText : 'transparent', borderColor: selected ? palette.accentText : palette.border }]}>
        <ThemedText type="smallBold" style={{ color: selected ? palette.background : palette.text }}>{optionKey}</ThemedText>
      </View>
      <ThemedText selectable style={styles.optionText}>{text}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  clock: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 8 },
  clockValue: { fontVariant: ['tabular-nums'], fontSize: 16 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  flag: { position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: 4 },
  passage: { borderLeftWidth: 4, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 },
  passageText: { lineHeight: 28 },
  option: { minHeight: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  badge: { width: 32, height: 32, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, minWidth: 0, fontSize: 17, lineHeight: 26 },
  pressed: { opacity: 0.7 },
});
