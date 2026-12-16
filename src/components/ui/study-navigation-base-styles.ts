import { StyleSheet } from 'react-native';

import { smallText } from '@/constants/small-text';

export const studyNavigationStyles = StyleSheet.create({
  cover: { minHeight: 128, overflow: 'hidden', borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 15, padding: 17, backgroundColor: '#4683B3' },
  tint: { ...StyleSheet.absoluteFill, backgroundImage: 'linear-gradient(90deg, rgba(23,104,161,.68), rgba(64,136,197,.12))' },
  darkTint: { backgroundColor: '#161E3938', backgroundImage: 'linear-gradient(90deg, #14192EE8, #252D5470)' },
  coverTitle: { color: '#FFFFFF', fontSize: 26, lineHeight: 31, fontWeight: '800' },
  coverSubtitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  coverProgress: { marginTop: 5, maxWidth: 205 },
  coverAction: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F3F8FD', alignItems: 'center', justifyContent: 'center' },
  darkCoverAction: { backgroundColor: '#A7A7E24D' },
  percentage: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  shortcut: { flex: 1, minHeight: 72, paddingHorizontal: 3, paddingVertical: 9, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 15, borderWidth: StyleSheet.hairlineWidth },
  shortcutLabel: { fontSize: smallText(11), fontWeight: '600', textAlign: 'center' },
  row: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 8, minHeight: 57, flexDirection: 'row', alignItems: 'center', gap: 10 },
  tile: { width: 40, height: 39, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  thumbnail: { width: 62, height: 43, borderRadius: 9 },
  play: { width: 25, height: 25, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  subtitle: { fontSize: 12 },
  pressed: { opacity: 0.65 },
});
