import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, Text, View, Platform } from 'react-native';

import { studyCoverImage } from '@/constants/study-artwork';
import { studyNavigationStyles as styles } from '@/components/ui/study-navigation-styles';
import { StudyIcon, studySymbol, type StudySymbol } from '@/components/ui/study-icon';
import { studyColors } from '@/constants/study-colors';
import { StudyProgressBar, StudyRing, useStudyColors } from '@/components/ui/study-screen';

const next = studySymbol('chevron.right', 'chevron_right');

export function StudyChevron({ size = 17, color }: { size?: number; color?: string }) {
  const colors = useStudyColors();
  return <StudyIcon name={next} size={size} color={color ?? colors.icon} />;
}

export function StudyCover({ title, subtitle, fraction, onPress, plain = false }: {
  title: string; subtitle: string; fraction?: number; onPress: () => void;
  /** Draw a flat card instead of the photo; used where the photo would repeat the home screen. */
  plain?: boolean;
}) {
  const colors = useStudyColors();
  const dark = colors === studyColors.dark;
  const web = Platform.OS === 'web' || plain;
  const card = web && { backgroundColor: colors.surface, borderColor: colors.border };
  const ink = web && { color: colors.title };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title + ', ' + subtitle} onPress={onPress}
      style={({ pressed }) => [styles.cover, card, pressed && styles.pressed]}>
      {!web && <Image source={studyCoverImage} contentFit="cover" style={StyleSheet.absoluteFill} />}
      {!web && <View pointerEvents="none" style={[styles.tint, dark && styles.darkTint]} />}
      <View style={styles.copy}>
        <Text numberOfLines={2} style={[styles.coverTitle, ink]}>{title}</Text>
        <Text style={[styles.coverSubtitle, web && { color: colors.secondary }]}>{subtitle}</Text>
        {fraction !== undefined && <StudyProgressBar fraction={fraction} tone={web ? 'surface' : 'onBlue'} style={styles.coverProgress} />}
      </View>
      {fraction === undefined ? <View style={[styles.coverAction, dark && styles.darkCoverAction]}>
        <StudyChevron size={20} color={dark ? '#FFFFFF' : colors.icon} />
      </View> : (
        <StudyRing progress={fraction} size={65} tone={web ? 'surface' : 'onBlue'}><Text style={[styles.percentage, ink]}>{Math.round(fraction * 100)}%</Text></StudyRing>
      )}
    </Pressable>
  );
}

export function StudyShortcut({ label, icon, onPress, disabled }: {
  label: string; icon: StudySymbol; onPress: () => void; disabled?: boolean;
}) {
  const colors = useStudyColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.shortcut, { backgroundColor: colors.surface, borderColor: colors.border, boxShadow: '0px 4px 9px ' + colors.shadow }, (disabled || pressed) && styles.pressed]}>
      <StudyIcon name={icon} color={colors.icon} size={24} />
      <Text style={[styles.shortcutLabel, { color: colors.title }]}>{label}</Text>
    </Pressable>
  );
}

export function StudyLinkRow({ title, subtitle, icon, thumbnail, end, onPress }: {
  title: string; subtitle?: string; icon: StudySymbol; thumbnail?: ImageSource | number;
  end?: React.ReactNode; onPress: () => void;
}) {
  const colors = useStudyColors();
  return (
    <Pressable accessibilityRole="link" onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, borderColor: colors.border, boxShadow: '0px 4px 8px ' + colors.shadow }, pressed && styles.pressed]}>
      <View style={[styles.tile, { backgroundColor: colors.iconFill }, !!thumbnail && styles.thumbnail]}>
        {!!thumbnail && <Image source={thumbnail} style={StyleSheet.absoluteFill} contentFit="cover" />}
        <View style={!!thumbnail && styles.play}>
          <StudyIcon name={icon} color={thumbnail ? '#FFFFFF' : colors.icon} size={thumbnail ? 13 : 19} />
        </View>
      </View>
      <View style={styles.copy}>
        <Text numberOfLines={2} style={[styles.rowTitle, { color: colors.title }]}>{title}</Text>
        {subtitle ? <Text numberOfLines={1} style={[styles.subtitle, { color: colors.secondary }]}>{subtitle}</Text> : null}
      </View>
      {end ?? <StudyChevron />}
    </Pressable>
  );
}
