import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SERIF, useJlptTheme } from '@/features/practice/theme/jlpt-theme';

/** Text in the JLPT identity: ink on paper, serif when it is Japanese or a headline. */
export function Txt({ children, size = 15, weight = '500', serif, color, style, ...rest }: {
  children?: ReactNode;
  size?: number;
  weight?: TextStyle['fontWeight'];
  serif?: boolean;
  color?: 'ink' | 'soft' | 'shu' | 'ai' | 'matsu' | 'onInk';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  selectable?: boolean;
  accessibilityLiveRegion?: 'polite';
}) {
  const t = useJlptTheme();
  const colors = { ink: t.ink, soft: t.inkSoft, shu: t.shu, ai: t.ai, matsu: t.matsu, onInk: t.onInk };
  return (
    <Text {...rest} style={[{ fontSize: size, lineHeight: Math.round(size * (serif ? 1.55 : 1.4)), fontWeight: weight, color: colors[color ?? 'ink'], fontFamily: serif ? SERIF : undefined }, style]}>
      {children}
    </Text>
  );
}

export function PaperScreen({ children }: { children: ReactNode }) {
  const t = useJlptTheme();
  return <View style={[styles.fill, { backgroundColor: t.paper }]}>{children}</View>;
}

export function PaperScroll({ children, contentStyle }: { children: ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.fill} contentContainerStyle={[styles.scroll, { paddingBottom: 32 + insets.bottom }, contentStyle]} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

/** The one bar at the top of every JLPT screen: back on the left, anything on the right, a rule beneath. No slab of colour. */
export function ScreenBar({ onBack, backLabel, title, right }: { onBack: () => void; backLabel: string; title?: string; right?: ReactNode }) {
  const t = useJlptTheme();
  return (
    <View style={[styles.bar, { borderBottomColor: t.rule }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} hitSlop={10} style={styles.back}>
        <Txt size={22} serif>←</Txt>
        <Txt size={13} color="soft" weight="600">{backLabel}</Txt>
      </Pressable>
      {title ? <Txt size={13} color="soft" weight="600" numberOfLines={1} style={styles.barTitle}>{title}</Txt> : <View style={styles.fill} />}
      {right}
    </View>
  );
}

/** A headline set like a magazine opener: a short vermilion rule and a kicker, then a large serif title. */
export function Masthead({ kicker, title, note }: { kicker: string; title: string; note?: string }) {
  const t = useJlptTheme();
  return (
    <View style={styles.masthead}>
      <View style={styles.kickerRow}>
        <View style={[styles.kickerRule, { backgroundColor: t.shu }]} />
        <Txt size={12} weight="700" color="shu" style={styles.kicker}>{kicker}</Txt>
      </View>
      <Txt size={34} weight="700" serif style={styles.title}>{title}</Txt>
      {note ? <Txt size={14} color="soft">{note}</Txt> : null}
    </View>
  );
}

/** A seal: a stamped rectangle in vermilion. Three or more characters sit on one line in a wider seal. */
export function Hanko({ text, tone = 'shu', size = 56 }: { text: string; tone?: 'shu' | 'matsu'; size?: number }) {
  const t = useJlptTheme();
  const color = tone === 'shu' ? t.shu : t.matsu;
  const long = text.length > 2;
  const font = Math.round(size * (long ? 0.3 : 0.4));
  return (
    <View accessible={false} style={[styles.hanko, { width: long ? Math.round(size * 1.5) : size, height: long ? Math.round(size * 0.7) : size, borderColor: color }]}>
      <Txt serif weight="800" size={font} style={{ color, textAlign: 'center', lineHeight: Math.round(font * 1.2) }} numberOfLines={1}>{text}</Txt>
    </View>
  );
}

export function Rule({ strong }: { strong?: boolean }) {
  const t = useJlptTheme();
  return <View style={{ height: strong ? 2 : StyleSheet.hairlineWidth, backgroundColor: strong ? t.ink : t.rule }} />;
}

/** A line in a list: a numeral, a title, a note and something on the right, set between hairlines instead of in a card. */
export function RuleRow({ index, title, meta, right, onPress, children, accessibilityLabel }: {
  index?: string; title: string; meta?: string; right?: ReactNode; onPress?: () => void; children?: ReactNode; accessibilityLabel?: string;
}) {
  const t = useJlptTheme();
  const content = (
    <View style={[styles.row, { borderBottomColor: t.rule }]}>
      {index ? <Txt serif size={26} weight="700" color="shu" style={styles.rowIndex}>{index}</Txt> : null}
      <View style={styles.rowBody}>
        <Txt serif size={19} weight="700">{title}</Txt>
        {meta ? <Txt size={13} color="soft">{meta}</Txt> : null}
        {children}
      </View>
      {right}
    </View>
  );
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.6 }}>{content}</Pressable>
    : content;
}

/** A button drawn as ink on paper: square-cornered, no shadow. `solid` is filled with ink, otherwise it is an outline. */
export function InkButton({ label, onPress, disabled, solid, tone = 'ink', style }: {
  label: string; onPress: () => void; disabled?: boolean; solid?: boolean; tone?: 'ink' | 'shu'; style?: StyleProp<ViewStyle>;
}) {
  const t = useJlptTheme();
  const color = tone === 'shu' ? t.shu : t.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: solid ? color : 'transparent', borderColor: color }, disabled && { opacity: 0.35 }, pressed && { opacity: 0.7 }, style]}>
      <Txt size={15} weight="700" style={{ color: solid ? t.onInk : color }} numberOfLines={1}>{label}</Txt>
    </Pressable>
  );
}

/** One thin tick per question: inked when answered, vermilion and taller for the current one. */
export function TickBar({ answered, current, flagged }: { answered: readonly boolean[]; current: number; flagged: readonly boolean[] }) {
  const t = useJlptTheme();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Đã làm ${answered.filter(Boolean).length} trên ${answered.length} câu`} style={styles.ticks}>
      {answered.map((done, index) => (
        <View key={index} style={styles.tickSlot}>
          <View style={{ height: index === current ? 10 : 5, borderRadius: 1, backgroundColor: index === current ? t.shu : done ? t.ink : t.rule }} />
          {flagged[index] && <View style={[styles.tickFlag, { backgroundColor: t.shu }]} />}
        </View>
      ))}
    </View>
  );
}

/** A sheet from the bottom, on paper. */
export function PaperSheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useJlptTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="Đóng" style={styles.scrim} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: t.paper, borderTopColor: t.ink, paddingBottom: Math.max(20, insets.bottom) }]}>
        <Txt serif size={22} weight="700" style={styles.sheetTitle}>{title}</Txt>
        <ScrollView contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 22, paddingTop: 8 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  barTitle: { flex: 1, textAlign: 'center' },
  masthead: { gap: 8, paddingTop: 22, paddingBottom: 20 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kickerRule: { width: 26, height: 2 },
  kicker: { letterSpacing: 1.6 },
  title: { lineHeight: 44 },
  hanko: { borderWidth: 3, borderRadius: 4, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-7deg' }] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18, borderBottomWidth: StyleSheet.hairlineWidth },
  rowIndex: { width: 34, textAlign: 'center' },
  rowBody: { flex: 1, minWidth: 0, gap: 4 },
  button: { minHeight: 50, borderWidth: 1.5, borderRadius: 3, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  ticks: { flexDirection: 'row', gap: 2, alignItems: 'flex-end', height: 18 },
  tickSlot: { flex: 1, minWidth: 2, justifyContent: 'flex-end' },
  tickFlag: { position: 'absolute', top: -2, alignSelf: 'center', width: 4, height: 4, borderRadius: 2 },
  scrim: { flex: 1, backgroundColor: 'rgba(20,16,10,0.55)' },
  sheet: { borderTopWidth: 3, paddingTop: 20, paddingHorizontal: 22, maxHeight: '78%' },
  sheetTitle: { marginBottom: 14 },
  sheetBody: { gap: 16, paddingBottom: 8 },
  levels: { flexDirection: 'row', gap: 4 },
  level: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  state: { gap: 12, paddingVertical: 24 },
  stateButton: { alignSelf: 'flex-start' },
});

/** Levels as large serif numerals in a row; the chosen one is underlined in vermilion. */
export function LevelTabs<T extends string>({ options, current, onSelect }: { options: readonly T[]; current: T; onSelect: (level: T) => void }) {
  const t = useJlptTheme();
  return (
    <View accessibilityRole="tablist" style={styles.levels}>
      {options.map((option) => {
        const active = option === current;
        return (
          <Pressable key={option} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onSelect(option)} style={[styles.level, { borderBottomColor: active ? t.shu : t.rule, borderBottomWidth: active ? 3 : StyleSheet.hairlineWidth }]}>
            <Txt serif size={22} weight={active ? '800' : '500'} color={active ? 'ink' : 'soft'}>{option}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Loading, missing and error states in the paper style. */
export function LoadState({ pending, error, retry, missing }: { pending: boolean; error?: unknown; retry: () => void; missing?: boolean }) {
  if (pending) return <Txt color="soft" accessibilityLiveRegion="polite" style={styles.state}>Đang tải…</Txt>;
  if (missing) return <Txt color="soft" style={styles.state}>Không tìm thấy nội dung này.</Txt>;
  if (!error) return null;
  return (
    <View style={styles.state}>
      <Txt color="soft">Không tải được nội dung. Vui lòng thử lại.</Txt>
      <InkButton label="Thử lại" onPress={retry} style={styles.stateButton} />
    </View>
  );
}
