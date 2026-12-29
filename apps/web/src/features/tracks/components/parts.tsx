import type { Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLearnerPalette } from '@/components/ui/learner-glass';
import { StudyIcon, studySymbol, type StudySymbol } from '@/components/ui/study-icon';
import { studyColors } from '@/constants/study-colors';

export const green = '#10B981';
export const greenWash = 'rgba(16,185,129,0.16)';
export const red = '#EF4444';

/**
 * Colours for these screens. `useStudyColors` only works below a `StudyScreen`, and the components here are
 * often the ones rendering it.
 */
export const useTrackColors = () => studyColors[useLearnerPalette().dark ? 'dark' : 'light'];

export const trackIcons = {
  vocab: studySymbol('character.book.closed', 'menu_book'),
  grammar: studySymbol('graduationcap', 'school'),
  test: studySymbol('checklist', 'quiz'),
  lock: studySymbol('lock', 'lock'),
  done: studySymbol('checkmark', 'check'),
  speaker: studySymbol('speaker.wave.2', 'volume_up'),
  mic: studySymbol('mic.fill', 'mic'),
  stop: studySymbol('stop.fill', 'stop'),
  bulb: studySymbol('lightbulb', 'lightbulb'),
  list: studySymbol('list.bullet', 'list'),
  close: studySymbol('xmark', 'close'),
  next: studySymbol('chevron.right', 'chevron_right'),
};

export const trackHref = (trackId: string) => `/courses/track/${trackId}` as Href;
export const lessonHref = (trackId: string, lessonId: string) => `/courses/track/${trackId}/lesson/${lessonId}` as Href;
export const practiceHref = (trackId: string, lessonId: string, mode?: string) =>
  `/courses/track/${trackId}/practice/${lessonId}${mode ? `?mode=${mode}` : ''}` as Href;

export function Button({ label, accessibilityLabel, icon, onPress, disabled, outline, tone = green }: {
  label: string;
  accessibilityLabel?: string;
  icon?: StudySymbol;
  onPress: () => void;
  disabled?: boolean;
  outline?: boolean;
  tone?: string;
}) {
  const color = outline ? tone : '#06281E';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, { borderColor: tone, backgroundColor: outline ? 'transparent' : tone, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}>
      {icon && <StudyIcon name={icon} color={color} size={18} />}
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ text, highlight }: { text: string; highlight?: boolean }) {
  const colors = useTrackColors();
  return (
    <View style={[styles.tag, { backgroundColor: highlight ? greenWash : colors.iconFill }]}>
      <Text style={[styles.tagText, { color: highlight ? green : colors.text }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flexGrow: 1, minHeight: 46, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1.5, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 14, fontWeight: '800' },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 7 },
  tagText: { fontSize: 11, fontWeight: '700' },
});
