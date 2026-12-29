import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { StudyIcon, type StudySymbol } from '@/components/ui/study-icon';

export const shadowingGreen = '#10B981';
export const shadowingGreenWash = 'rgba(16,185,129,0.16)';

/** Compact button with an icon, a short text, or both. Smaller than LearnerControl so the video keeps its room. */
export function Chip({ label, text, icon, selected, disabled, onPress }: {
  /** Read by screen readers. */
  label: string;
  text?: string;
  icon?: StudySymbol;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const palette = useLearnerPalette();
  const color = selected ? (palette.dark ? '#6EE7B7' : '#047857') : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? shadowingGreenWash : palette.surface, borderColor: palette.border },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.7 },
      ]}>
      {icon && <StudyIcon name={icon} color={color} size={18} />}
      {text && <ThemedText type="smallBold" style={{ color }}>{text}</ThemedText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minWidth: 40, minHeight: 40, paddingHorizontal: 12, gap: 6, borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
});
