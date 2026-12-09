import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { RubyText, TextTools } from '@/features/practice/components/ruby-text';
import { stripRuby } from '@/features/practice/utils/ruby';

export const NAVY = '#1E293B';
export const AMBER = '#F59E0B';
const WARNING_SECONDS = 5 * 60;

/** Seconds as m:ss, or h:mm:ss for an hour or more. */
export function formatClock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** The dark bar at the top of every exam screen: a back control, a title, and whatever sits on the right. */
export function ExamBar({ onBack, backLabel, backHint, title, badge, glyph = '✕', children }: {
  onBack: () => void; backLabel: string; backHint?: string; title: string; badge?: string; glyph?: string; children?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} accessibilityHint={backHint} onPress={onBack} style={styles.back} hitSlop={8}>
        <ThemedText style={styles.backGlyph}>{glyph}</ThemedText>
        <ThemedText type="small" style={styles.mutedOnNavy}>{backLabel}</ThemedText>
      </Pressable>
      <View style={styles.barTitle}>
        <ThemedText type="smallBold" style={styles.onNavy} numberOfLines={2}>{title}</ThemedText>
        {badge ? <View style={styles.badge}><ThemedText type="smallBold" style={styles.onNavy}>{badge}</ThemedText></View> : null}
      </View>
      {children}
    </View>
  );
}

/** Time left in the open section (the one that matters), with the whole exam under it. */
export function TimerPill({ sectionLeft, left }: { sectionLeft?: number; left: number }) {
  const shown = sectionLeft ?? left;
  const urgent = shown <= WARNING_SECONDS;
  return (
    <View accessible accessibilityLabel={`Còn lại ${formatClock(shown)}${sectionLeft !== undefined ? `, cả bài còn ${formatClock(left)}` : ''}`}
      style={[styles.timer, urgent && { borderColor: AMBER }]}>
      <ThemedText style={[styles.timerValue, { color: urgent ? AMBER : '#FFFFFF' }]}>⏱ {formatClock(shown)}</ThemedText>
      <ThemedText type="small" style={styles.mutedOnNavy}>{sectionLeft !== undefined ? `Cả bài ${formatClock(left)}` : 'Còn lại'}</ThemedText>
    </View>
  );
}

export function SubmitButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.submit, disabled && { opacity: 0.5 }]}>
      <ThemedText type="smallBold" style={styles.onAmber}>{label}</ThemedText>
    </Pressable>
  );
}

/** Where the learner is in the section: the part, the question count, flags, and a progress bar. */
export function ExamSubBar({ sectionTitle, index, total, answered, flagged }: {
  sectionTitle: string; index: number; total: number; answered: number; flagged: number;
}) {
  const palette = useLearnerPalette();
  return (
    <View style={[styles.sub, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
      <View style={styles.subRow}>
        <ThemedText type="smallBold" style={styles.subTitle} numberOfLines={2}>{sectionTitle}</ThemedText>
        <View style={styles.subCount}>
          <ThemedText type="smallBold">Câu {index + 1} / {total}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary"> (Đã làm {answered} câu)</ThemedText>
          {flagged > 0 && (
            <View style={styles.flagChip}><ThemedText type="smallBold" style={styles.flagText}>🚩 {flagged}</ThemedText></View>
          )}
        </View>
      </View>
      <ProgressBar label="Số câu đã làm" value={answered} max={total} />
    </View>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const palette = useLearnerPalette();
  const share = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }}
      style={[styles.track, { backgroundColor: palette.selection }]}>
      <View style={[styles.fill, { backgroundColor: '#2563EB', width: `${share * 100}%` }]} />
    </View>
  );
}

/** The bar that stays at the bottom: previous, flag, the question list, next. */
export function ExamBottomBar({ onPrev, onNext, onFlag, onList, canPrev, canNext, flagged, position, disabled }: {
  onPrev: () => void; onNext: () => void; onFlag: () => void; onList: () => void;
  canPrev: boolean; canNext: boolean; flagged: boolean; position: string; disabled?: boolean;
}) {
  const palette = useLearnerPalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bottom, { backgroundColor: palette.surface, borderTopColor: palette.border, paddingBottom: Math.max(10, insets.bottom) }]}>
      <BarButton label="◀ Trước" accessibilityLabel="Câu trước" disabled={!canPrev || disabled} onPress={onPrev} />
      <BarButton label={flagged ? '🚩 Bỏ dấu' : '🚩 Đánh dấu'} accessibilityLabel={flagged ? 'Bỏ đánh dấu' : 'Đánh dấu câu'} selected={flagged} onPress={onFlag} />
      <BarButton label={`⊞ ${position}`} accessibilityLabel={`Danh sách câu, đang ở ${position}`} onPress={onList} />
      <BarButton label="Sau ▶" accessibilityLabel="Câu sau" primary disabled={!canNext || disabled} onPress={onNext} />
    </View>
  );
}

export function BarButton({ label, accessibilityLabel, onPress, disabled, primary, selected }: {
  label: string; accessibilityLabel: string; onPress: () => void; disabled?: boolean; primary?: boolean; selected?: boolean;
}) {
  const palette = useLearnerPalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
      style={[styles.barButton, {
        backgroundColor: primary ? '#2563EB' : selected ? palette.selection : palette.background,
        borderColor: primary ? '#2563EB' : selected ? AMBER : palette.border,
      }, disabled && { opacity: 0.4 }]}>
      <ThemedText type="smallBold" style={{ color: primary ? '#FFFFFF' : palette.text }} numberOfLines={1}>{label}</ThemedText>
    </Pressable>
  );
}

/** A sheet that rises from the bottom over the exam; tapping outside closes it. */
export function BottomSheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const palette = useLearnerPalette();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="Đóng" style={styles.scrim} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: palette.surface, paddingBottom: Math.max(16, insets.bottom) }]}>
        <ThemedText type="smallBold" style={styles.sheetTitle}>{title}</ThemedText>
        <ScrollView contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
      </View>
    </Modal>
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
              backgroundColor: done ? '#2563EB' : palette.background,
              borderColor: active ? AMBER : done ? '#2563EB' : palette.border,
              borderWidth: active ? 2 : StyleSheet.hairlineWidth,
            }]}>
            <ThemedText type="smallBold" style={{ color: done ? '#FFFFFF' : palette.text }}>{index + 1}</ThemedText>
            {flagged[index] && <View style={[styles.flag, { backgroundColor: palette.danger }]} />}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The reading passage on a paper-toned card, with the reading tools above it. */
export function PassageCard({ text }: { text?: string | null }) {
  const palette = useLearnerPalette();
  return (
    <View style={[styles.paper, { backgroundColor: palette.dark ? '#2B2A27' : '#FAF8F5', borderColor: palette.dark ? '#3D3A34' : '#EDE7DD' }]}>
      <TextTools />
      {text ? <RubyText text={text} style={styles.passageText} /> : null}
    </View>
  );
}

/** An answer choice: the whole card is the target; the chosen one is marked by colour, a check and its label. */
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
  const info = palette.dark ? '#172554' : '#EFF6FF';
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={`${optionKey}. ${stripRuby(text)}${struck ? ', đã loại trừ' : ''}`} accessibilityState={{ selected, disabled }}
      accessibilityHint="Chạm giữ để loại trừ đáp án" disabled={disabled} onPress={onPress} onLongPress={onLongPress}
      style={({ pressed }) => [styles.option, {
        backgroundColor: selected ? info : palette.surface,
        borderColor: selected ? '#2563EB' : palette.border,
        borderWidth: selected ? 2 : 1,
      }, pressed && !disabled && styles.pressed]}>
      <View style={[styles.optionNo, { backgroundColor: selected ? '#2563EB' : 'transparent', borderColor: selected ? '#2563EB' : palette.border }]}>
        <ThemedText type="smallBold" style={{ color: selected ? '#FFFFFF' : palette.text }}>{selected ? '✓' : optionKey}</ThemedText>
      </View>
      <View style={styles.optionBody}>
        <View style={struck ? styles.struck : undefined}><RubyText text={text} style={styles.optionText} /></View>
        {selected && <ThemedText type="small" style={{ color: '#2563EB' }}>Đã chọn</ThemedText>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: NAVY, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 10, paddingTop: 4 },
  back: { alignItems: 'center', minWidth: 44, minHeight: 44, justifyContent: 'center' },
  backGlyph: { color: '#FFFFFF', fontSize: 20, lineHeight: 22 },
  barTitle: { flex: 1, minWidth: 0, gap: 4, alignItems: 'flex-start' },
  badge: { backgroundColor: '#334155', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 1 },
  onNavy: { color: '#FFFFFF' },
  mutedOnNavy: { color: '#CBD5E1' },
  onAmber: { color: '#1F1300' },
  timer: { alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#475569', backgroundColor: '#0F172A', paddingHorizontal: 10, paddingVertical: 4 },
  timerValue: { fontSize: 18, lineHeight: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  submit: { backgroundColor: AMBER, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  sub: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  subRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  subTitle: { flexShrink: 1 },
  subCount: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  flagChip: { backgroundColor: '#FEF3C7', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, marginLeft: 6 },
  flagText: { color: '#92400E' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  bottom: { flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  barButton: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 16, paddingHorizontal: 16, maxHeight: '75%' },
  sheetTitle: { fontSize: 17, marginBottom: 12 },
  sheetBody: { gap: 14, paddingBottom: 8 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  flag: { position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: 4 },
  paper: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  passageText: { fontSize: 16, lineHeight: 34 },
  option: { minHeight: 60, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  optionNo: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  optionBody: { flex: 1, minWidth: 0, gap: 2 },
  optionText: { fontSize: 17, lineHeight: 34 },
  struck: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
});
