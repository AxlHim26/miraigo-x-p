import { StyleSheet } from 'react-native';

import { smallText } from '@/constants/small-text';
import { MaxContentWidth } from '@/constants/theme';

export const learnerStyles = StyleSheet.create({
  canvas: { flexGrow: 1, alignItems: 'center' },
  container: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: 20, paddingTop: 24, gap: 18 },
  canvasWash: { position: 'absolute', top: 0, left: 0, right: 0, height: 310 },
  heading: { gap: 6 },
  eyebrow: { letterSpacing: 1.25, fontSize: smallText(11) },
  title: { fontSize: 32, lineHeight: 37, letterSpacing: -0.8, fontWeight: '800' },
  description: { fontSize: 15, lineHeight: 22 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 6 },
  sectionTitle: { flexShrink: 1, fontSize: 20, lineHeight: 26, letterSpacing: -0.35, fontWeight: '800' },
  panel: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 8 },
  featureGlyph: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  featureGlyphText: { fontSize: 20, lineHeight: 26, fontWeight: '800' },
  tile: { flexBasis: 140, flexGrow: 1 },
  tilePanel: { flex: 1, minHeight: 136, gap: 9 },
  tileTitle: { fontSize: 16, lineHeight: 21 },
  tilePressed: { opacity: 0.76 },
  hero: { borderRadius: 28, borderWidth: StyleSheet.hairlineWidth, padding: 20, overflow: 'hidden', gap: 12 },
  heroGlyph: { position: 'absolute', right: 18, top: 26, fontSize: 76, lineHeight: 98, fontWeight: '800', opacity: 0.16 },
  control: { minHeight: 44, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  controlLabel: { flexShrink: 1, textAlign: 'center' },
  controlGlyph: { fontSize: 17, fontWeight: '700' },
});
