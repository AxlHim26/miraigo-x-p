import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AMBER, NAVY, ON_AMBER, useJlptTheme } from '@/features/practice/theme/jlpt-theme';

const web = Platform.OS === 'web';

/** Text in the app's own font and the JLPT colours. */
export function Txt({ children, size = 15, weight = '500', color, style, ...rest }: {
  children?: ReactNode;
  size?: number;
  weight?: TextStyle['fontWeight'];
  color?: 'ink' | 'soft' | 'accent' | 'bad' | 'good' | 'onAccent' | 'white' | 'mutedWhite';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  selectable?: boolean;
  accessibilityLiveRegion?: 'polite';
}) {
  const t = useJlptTheme();
  const colors = { ink: t.ink, soft: t.soft, accent: t.accent, bad: t.bad, good: t.good, onAccent: t.onAccent, white: '#FFFFFF', mutedWhite: '#CBD5E1' };
  return <Text {...rest} style={[{ fontSize: size, lineHeight: Math.round(size * 1.4), fontWeight: weight, color: colors[color ?? 'ink'] }, style]}>{children}</Text>;
}

export function JlptScreen({ children }: { children: ReactNode }) {
  const t = useJlptTheme();
  return <View style={[styles.fill, { backgroundColor: t.bg }, web && styles.webScreen]}>{children}</View>;
}

export function JlptScroll({ children, contentStyle }: { children: ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.fill} contentContainerStyle={[styles.scroll, web && styles.webScroll, { paddingBottom: 28 + insets.bottom }, contentStyle]} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

/** The navy bar at the top of every JLPT screen: back on the left, the title, and anything on the right. */
export function ScreenBar({ onBack, backLabel, title, right }: { onBack: () => void; backLabel: string; title?: string; right?: ReactNode }) {
  if (web) return <WebBar onBack={onBack} backLabel={backLabel} title={title} right={right} />;
  return (
    <View style={styles.bar}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} hitSlop={10} style={styles.back}>
        <Txt size={20} weight="700" color="white">←</Txt>
        <Txt size={13} color="mutedWhite" weight="600">{backLabel}</Txt>
      </Pressable>
      {title ? <Txt size={14} weight="700" color="white" numberOfLines={1} style={styles.barTitle}>{title}</Txt> : <View style={styles.fill} />}
      {right}
    </View>
  );
}

/** Web: a plain back link above the page, no coloured bar. Anything on the right keeps a dark chip so white text stays legible. */
function WebBar({ onBack, backLabel, title, right }: { onBack: () => void; backLabel: string; title?: string; right?: ReactNode }) {
  const t = useJlptTheme();
  return (
    <View style={[styles.webBar, { borderBottomColor: t.rule }]}>
      <Pressable accessibilityRole="link" accessibilityLabel={backLabel} onPress={onBack} style={({ hovered }) => [styles.back, hovered && { opacity: 0.7 }]}>
        <Txt size={14} weight="500" color="soft">← {backLabel}</Txt>
      </Pressable>
      {title ? <Txt size={14} weight="600" numberOfLines={1} style={styles.barTitle}>{title}</Txt> : <View style={styles.fill} />}
      {right ? <View style={[styles.webBarRight, { backgroundColor: NAVY }]}>{right}</View> : null}
    </View>
  );
}

/** A page headline: a small label above a bold title, and an optional note. */
export function PageTitle({ kicker, title, note }: { kicker?: string; title: string; note?: string }) {
  return (
    <View style={styles.pageTitle}>
      {kicker ? <Txt size={web ? 13 : 12} weight={web ? '600' : '700'} color={web ? 'soft' : 'accent'} style={web ? styles.webKicker : styles.kicker}>{kicker}</Txt> : null}
      <Txt size={web ? 28 : 26} weight={web ? '700' : '800'} style={styles.title}>{title}</Txt>
      {note ? <Txt size={web ? 15 : 14} color="soft">{note}</Txt> : null}
    </View>
  );
}

/** A status pill: green for a pass or a right answer, red for a fail or a wrong one. */
export function Badge({ label, tone }: { label: string; tone: 'good' | 'bad' | 'accent' }) {
  const t = useJlptTheme();
  const color = tone === 'good' ? t.good : tone === 'bad' ? t.bad : t.accent;
  const background = tone === 'good' ? t.goodSurface : tone === 'bad' ? t.badSurface : t.surfaceAlt;
  return (
    <View accessible={false} style={[styles.badge, { backgroundColor: background }]}>
      <Txt size={13} weight="800" style={{ color }} numberOfLines={1}>{label}</Txt>
    </View>
  );
}

/** A white rounded card with a numbered circle, a title, a note and something at the right. */
export function ListCard({ index, title, meta, right, onPress, children, accessibilityLabel }: {
  index?: string; title: string; meta?: string; right?: ReactNode; onPress?: () => void; children?: ReactNode; accessibilityLabel?: string;
}) {
  const t = useJlptTheme();
  const content = (
    <View style={[web ? styles.webRow : styles.card, { backgroundColor: t.surface, borderColor: t.rule }]}>
      {index ? (web
        ? <Txt size={13} color="soft" style={styles.webIndex}>{index}</Txt>
        : <View style={[styles.index, { backgroundColor: t.surfaceAlt }]}><Txt size={16} weight="800" color="accent">{index}</Txt></View>) : null}
      <View style={styles.cardBody}>
        <Txt size={web ? 17 : 16} weight={web ? '600' : '700'}>{title}</Txt>
        {meta ? <Txt size={13} color="soft">{meta}</Txt> : null}
        {children}
      </View>
      {right}
    </View>
  );
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} onPress={onPress}
      style={({ pressed, hovered }) => [pressed && { opacity: 0.7 }, web && hovered && { backgroundColor: t.surfaceAlt }]}>{content}</Pressable>
    : content;
}

/** A rounded button: blue (the default), amber for the action that finishes something, or an outline. */
export function JlptButton({ label, onPress, disabled, solid, tone = 'accent', style }: {
  label: string; onPress: () => void; disabled?: boolean; solid?: boolean; tone?: 'accent' | 'amber'; style?: StyleProp<ViewStyle>;
}) {
  const t = useJlptTheme();
  const color = tone === 'amber' ? AMBER : t.accent;
  const textColor = tone === 'amber' ? ON_AMBER : t.onAccent;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, web && styles.webButton, { backgroundColor: solid ? color : 'transparent', borderColor: color }, disabled && { opacity: 0.4 }, pressed && { opacity: 0.75 }, style]}>
      <Txt size={15} weight="700" style={{ color: solid ? textColor : color }} numberOfLines={1}>{label}</Txt>
    </Pressable>
  );
}

/** Progress through a section: a bar filled to the current question. */
export function ProgressTrack({ value, max, label }: { value: number; max: number; label: string }) {
  const t = useJlptTheme();
  const share = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }} style={[styles.track, { backgroundColor: t.rule }]}>
      <View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: t.accent, borderRadius: 3 }} />
    </View>
  );
}

/** A sheet from the bottom. */
export function JlptSheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useJlptTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="Đóng" style={styles.scrim} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: t.surface, paddingBottom: Math.max(20, insets.bottom) }]}>
        <Txt size={18} weight="800" style={styles.sheetTitle}>{title}</Txt>
        <ScrollView contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

/** Loading, missing and error states. */
export function LoadState({ pending, error, retry, missing }: { pending: boolean; error?: unknown; retry: () => void; missing?: boolean }) {
  if (pending) return <Txt color="soft" accessibilityLiveRegion="polite" style={styles.state}>Đang tải…</Txt>;
  if (missing) return <Txt color="soft" style={styles.state}>Không tìm thấy nội dung này.</Txt>;
  if (!error) return null;
  return (
    <View style={styles.state}>
      <Txt color="soft">Không tải được nội dung. Vui lòng thử lại.</Txt>
      <JlptButton label="Thử lại" onPress={retry} style={styles.stateButton} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 8, gap: 10 },
  bar: { backgroundColor: NAVY, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 56 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  barTitle: { flex: 1, textAlign: 'center' },
  pageTitle: { gap: 6, paddingTop: 14, paddingBottom: 8 },
  kicker: { letterSpacing: 0.8 },
  title: { lineHeight: 32 },
  badge: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, alignSelf: 'flex-start' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14 },
  index: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, minWidth: 0, gap: 4 },
  button: { minHeight: 50, borderWidth: 1.5, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 18, paddingHorizontal: 18, maxHeight: '78%' },
  sheetTitle: { marginBottom: 14 },
  sheetBody: { gap: 14, paddingBottom: 8 },
  state: { gap: 12, paddingVertical: 24 },
  webScreen: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  webScroll: { paddingHorizontal: 0, paddingTop: 0 },
  webBar: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingBottom: 4 },
  webBarRight: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  webKicker: { letterSpacing: 0 },
  webRow: { flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, paddingVertical: 16, paddingHorizontal: 4 },
  webIndex: { width: 20, fontVariant: ['tabular-nums'] },
  webButton: { minHeight: 40, borderRadius: 8, borderWidth: 1 },
  stateButton: { alignSelf: 'flex-start' },
});
