import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { StudyColors } from '@/constants/study-colors';

export type CoverMotifKind = 'reading' | 'listening' | 'grammar' | 'speaking';

/** Which pastel each skill owns, so a skill keeps its colour wherever it shows up. */
export function motifTint(kind: CoverMotifKind, colors: StudyColors) {
  return { reading: colors.sage, listening: colors.skyBlue, grammar: colors.peach, speaking: colors.pink }[kind];
}

/** A small drawing for a skill's cover tile: an open book, headphones, formula chips or a speech bubble. */
export function CoverMotif({ kind, colors, size = 88 }: { kind: CoverMotifKind; colors: StudyColors; size?: number }) {
  const ink = colors.title;
  const paper = colors.surface;
  const bg = motifTint(kind, colors);
  return (
    <View accessible={false} style={[styles.tile, { width: size, height: size, backgroundColor: bg }]}>
      {kind === 'reading' && (
        <Svg width={size} height={size} viewBox="0 0 88 88">
          <Path d="M44 26 Q30 20 14 24 V64 Q30 60 44 66Z" fill={paper} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
          <Path d="M44 26 Q58 20 74 24 V64 Q58 60 44 66Z" fill={paper} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
          <Path d="M21 35 H38 M21 43 H36 M51 35 H68 M51 43 H66" stroke={ink} strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />
          <Path d="M60 22 V40 L65 36 L70 40 V24" fill={colors.pink} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
        </Svg>
      )}
      {kind === 'listening' && (
        <Svg width={size} height={size} viewBox="0 0 88 88">
          <Path d="M20 52 V46 A24 24 0 0 1 68 46 V52" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" />
          <Rect x={13} y={48} width={14} height={22} rx={7} fill={paper} stroke={ink} strokeWidth={3} />
          <Rect x={61} y={48} width={14} height={22} rx={7} fill={paper} stroke={ink} strokeWidth={3} />
          <Path d="M36 44 V56 M44 38 V62 M52 44 V56" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
        </Svg>
      )}
      {kind === 'speaking' && (
        <Svg width={size} height={size} viewBox="0 0 88 88">
          <Path d="M16 24 H72 A6 6 0 0 1 78 30 V52 A6 6 0 0 1 72 58 H46 L32 70 V58 H16 A6 6 0 0 1 10 52 V30 A6 6 0 0 1 16 24Z" fill={paper} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
          <Circle cx={30} cy={41} r={3.4} fill={ink} />
          <Circle cx={44} cy={41} r={3.4} fill={ink} />
          <Circle cx={58} cy={41} r={3.4} fill={ink} />
        </Svg>
      )}
      {kind === 'grammar' && (
        <View style={styles.chips}>
          <Text style={[styles.chip, { backgroundColor: colors.skyBlue, color: ink }]}>N1</Text>
          <Text style={[styles.chip, { backgroundColor: paper, color: ink }]}>は</Text>
          <Text style={[styles.chip, { backgroundColor: colors.pink, color: ink }]}>N2</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  chips: { gap: 3, alignItems: 'center' },
  chip: { minWidth: 44, textAlign: 'center', fontSize: 13, lineHeight: 17, fontWeight: '800', paddingVertical: 2, paddingHorizontal: 8, borderRadius: 9, overflow: 'hidden' },
});
