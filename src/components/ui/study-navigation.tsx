import { Image, type ImageSource } from 'expo-image';

import { CozyScene } from '@/components/ui/cozy-scene';
import { Mascot } from '@/components/ui/mascot';
import { Pressable, StyleSheet, Text, View, Platform } from 'react-native';

import { studyNavigationStyles as styles } from '@/components/ui/study-navigation-styles';
import { StudyIcon, studySymbol, type StudySymbol } from '@/components/ui/study-icon';
import { StudyProgressBar, useStudyColors } from '@/components/ui/study-screen';

const next = studySymbol('chevron.right', 'chevron_right');

export function StudyChevron({ size = 17, color }: { size?: number; color?: string }) {
  const colors = useStudyColors();
  return <StudyIcon name={next} size={size} color={color ?? colors.icon} />;
}

export function StudyCover({ title, subtitle, fraction, onPress, plain = false }: {
  title: string; subtitle: string; fraction?: number; onPress: () => void;
  /** Draw a flat card without the scene thumbnail; used on the web and where the picture would repeat. */
  plain?: boolean;
}) {
  const colors = useStudyColors();
  const flat = Platform.OS === 'web' || plain;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title + ', ' + subtitle} onPress={onPress}
      style={({ pressed }) => [styles.cover, { backgroundColor: colors.surface, boxShadow: '0px 8px 22px ' + colors.shadow }, pressed && styles.pressed]}>
      {!flat && (
        <View accessible={false} style={[styles.thumb, { backgroundColor: colors.skyBlue }]}>
          <CozyScene colors={colors} />
          <View style={styles.thumbMascot}><Mascot size={60} pose="read" bob={false} /></View>
        </View>
      )}
      <View style={styles.coverCopy}>
        <Text numberOfLines={2} style={[styles.coverTitle, { color: colors.title }]}>{title}</Text>
        <Text numberOfLines={2} style={[styles.coverSubtitle, { color: colors.secondary }]}>{subtitle}</Text>
        {fraction !== undefined && <StudyProgressBar fraction={fraction} style={styles.coverProgress} />}
      </View>
      {fraction === undefined
        ? <View style={[styles.coverAction, { backgroundColor: colors.sage }]}><StudyChevron size={20} color={colors.title} /></View>
        : <Text style={[styles.percentage, { color: colors.title }]}>{Math.round(fraction * 100)}%</Text>}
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
      style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, boxShadow: '0px 6px 16px ' + colors.shadow }, pressed && styles.pressed]}>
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
