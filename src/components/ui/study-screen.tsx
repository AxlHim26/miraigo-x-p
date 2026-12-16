import { useRouter, type Href } from 'expo-router';
import { createContext, useContext, type ComponentRef, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, ScrollView, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { CozyScene } from '@/components/ui/cozy-scene';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { Mascot } from '@/components/ui/mascot';
import { StudyIcon, studySymbol, type StudySymbol } from '@/components/ui/study-icon';
import { studyScreenStyles as styles } from '@/components/ui/study-screen-styles';
import { studyColors } from '@/constants/study-colors';

const backIcon = studySymbol('chevron.left', 'chevron_left');
const Palette = createContext(studyColors.light);

export const useStudyColors = () => useContext(Palette);

export function StudyScreen({ title, hint, subtitle, titleAccessory, back, onBack, action, children, footer, restartKey, scrollRef, onContentSizeChange, largeTitle = false }: PropsWithChildren<{
  title: string;
  hint?: string;
  subtitle?: string;
  titleAccessory?: ReactNode;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  onContentSizeChange?: () => void;
  back?: Href;
  onBack?: () => void;
  action?: ReactNode;
  footer?: ReactNode;
  restartKey?: string | number;
  largeTitle?: boolean;
}>) {
  const router = useRouter();
  const { dark } = useLearnerPalette();
  const colors = studyColors[dark ? 'dark' : 'light'];
  const web = Platform.OS === 'web';
  const scene = !web && !!hint && !back;
  const goBack = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else if (back) router.replace(back);
  };
  return (
    <Palette.Provider value={colors}>
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        {web && back && (
          <View style={styles.backRow}>
            <Pressable accessibilityRole="link" onPress={goBack} style={styles.backLink}>
              <StudyIcon name={backIcon} size={18} color={colors.secondary} />
              <Text style={[styles.hint, { color: colors.secondary }]}>Quay lại</Text>
            </Pressable>
          </View>
        )}
        <View style={scene && styles.sceneHeader}>
        {scene && (
          <>
            <View pointerEvents="none" style={styles.sceneHill}><CozyScene colors={colors} /></View>
            <View pointerEvents="none" style={[styles.sceneMascot, { right: action ? 66 : 16 }]}><Mascot size={72} pose="wave" bob={false} /></View>
          </>
        )}
        <View style={[styles.header, hint && styles.homeHeader]}>
          {back && !web && (
            <StudyIconButton icon={backIcon} label="Quay lại" iconColor={dark ? colors.title : undefined} onPress={goBack} />
          )}
          {!back && action && !hint && <View style={styles.headerSpacer} />}
          {titleAccessory}
          <View style={styles.headerCopy}>
            {hint && <Text style={[styles.hint, { color: colors.secondary }]}>{hint}</Text>}
            <Text
              accessibilityRole="header"
              style={[styles.headerTitle, { color: colors.title }, !hint && !titleAccessory && !largeTitle && styles.centered, largeTitle && styles.largeTitle]}
              numberOfLines={2}>
              {title}
            </Text>
            {!!subtitle && <Text style={[styles.hint, !hint && !titleAccessory && styles.subtitle, { color: colors.secondary }]}>{subtitle}</Text>}
          </View>
          {action ?? (back && !web && <View style={styles.headerSpacer} />)}
        </View>
        </View>
        <ScrollView
          ref={scrollRef}
          onContentSizeChange={onContentSizeChange}
          contentInsetAdjustmentBehavior="automatic"
          key={restartKey}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.body}>
          {children}
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </View>
    </Palette.Provider>
  );
}

export function StudyIconButton({ icon, label, onPress, selected, primary, disabled, size = 42, iconColor, tint }: {
  icon: StudySymbol;
  label: string;
  onPress: () => void;
  selected?: boolean;
  primary?: boolean;
  disabled?: boolean;
  size?: number;
  iconColor?: string;
  /** Fill the button with one of the pastel accents, for answer buttons like "remembered" and "again". */
  tint?: 'pink' | 'sage' | 'sky' | 'peach';
}) {
  const colors = useStudyColors();
  const tinted = tint ? { pink: colors.pink, sage: colors.sage, sky: colors.skyBlue, peach: colors.peach }[tint] : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size, height: size, borderRadius: size / 2,
          backgroundColor: tinted ?? (primary ? colors.sage : selected ? colors.peach : colors.surface),
          boxShadow: tinted || primary || selected ? undefined : `0px 3px 8px ${colors.shadow}`,
          opacity: pressed || disabled ? 0.55 : 1,
        },
      ]}>
      <StudyIcon name={icon} color={iconColor ?? (tinted || primary || selected ? colors.title : colors.icon)} size={primary ? 25 : 19} />
    </Pressable>
  );
}

export function StudyPanel({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const colors = useStudyColors();
  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, boxShadow: `0px 6px 18px ${colors.shadow}` }, style]}>
      {children}
    </View>
  );
}

export function StudyText({ children, heading = false }: PropsWithChildren<{ heading?: boolean }>) {
  const colors = useStudyColors();
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      style={[heading ? styles.sectionTitle : styles.paragraph, { color: heading ? colors.title : colors.secondary }]}>
      {children}
    </Text>
  );
}

export function StudyPills<T extends string>({ options, current, onSelect }: {
  options: readonly T[];
  current: T;
  onSelect: (option: T) => void;
}) {
  const colors = useStudyColors();
  return (
    <View style={styles.pills}>
      {options.map((option) => {
        const selected = option === current;
        return (
          <Pressable key={option} accessibilityRole="tab" accessibilityState={{ selected }}
            onPress={() => onSelect(option)}
            style={({ pressed }) => [styles.pill, {
              backgroundColor: selected ? colors.peach : colors.surface,
              opacity: pressed ? 0.72 : 1,
              boxShadow: selected ? undefined : `0px 2px 6px ${colors.shadow}`,
            }]}>
            <Text style={[styles.pillText, { color: selected ? colors.title : colors.text }]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StudyActionButton({ label, onPress, secondary = false, disabled = false, icon, tone = 'blue' }: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  icon?: StudySymbol;
  tone?: 'blue' | 'ink';
}) {
  const colors = useStudyColors();
  const light = colors === studyColors.light;
  const ink = tone === 'ink';
  const fill = secondary ? colors.peach : ink ? (light ? '#4A3329' : colors.primary) : colors.sage;
  const textColor = secondary || !ink ? colors.title : '#FFFFFF';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.action, {
        backgroundColor: fill,
        opacity: pressed || disabled ? 0.5 : 1,
      }]}>
      {icon && <StudyIcon name={icon} color={textColor} size={17} />}
      <Text style={[styles.actionLabel, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

export function StudyProgressBar({ fraction, style, tone = 'surface' }: {
  fraction: number; style?: StyleProp<ViewStyle>; tone?: 'surface' | 'onBlue';
}) {
  const colors = useStudyColors();
  const percent = Math.max(0, Math.min(100, fraction * 100));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
      style={[styles.track, { backgroundColor: tone === 'onBlue' ? '#FFFFFF55' : colors.track }, style]}>
      <View style={[styles.fill, { backgroundColor: tone === 'onBlue' && colors === studyColors.light ? '#FFFFFF' : colors.icon, width: `${percent}%` }]} />
    </View>
  );
}

export function StudyRing({ progress, size = 83, tone = 'surface', children }: PropsWithChildren<{
  progress: number; size?: number; tone?: 'surface' | 'onBlue';
}>) {
  const colors = useStudyColors();
  const borderWidth = size > 110 ? 10 : size <= 60 ? 4 : 7;
  const half = size / 2;
  const angle = Math.max(0, Math.min(1, progress)) * 360;
  const shape = { width: size, height: size, borderRadius: half, borderWidth };
  const fill = tone === 'onBlue' && colors === studyColors.light ? '#FFFFFF' : colors.icon;
  const arc = { borderTopColor: fill, borderRightColor: fill, borderBottomColor: 'transparent', borderLeftColor: 'transparent' };
  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      <View style={[styles.ringBorder, shape, { borderColor: tone === 'onBlue' ? '#FFFFFF55' : colors.track }]} />
      {angle > 0 && (
        <View style={[styles.ringClip, { left: half, width: half, height: size }]}>
          <View style={[styles.ringBorder, shape, arc, { left: -half, transform: [{ rotate: `${Math.min(angle, 180) - 135}deg` }] }]} />
        </View>
      )}
      {angle > 180 && (
        <View style={[styles.ringClip, { left: 0, width: half, height: size }]}>
          <View style={[styles.ringBorder, shape, arc, { transform: [{ rotate: `${angle - 135}deg` }] }]} />
        </View>
      )}
      {children}
    </View>
  );
}
