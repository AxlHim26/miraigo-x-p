import { StyleSheet } from 'react-native';

import { smallText } from '@/constants/small-text';

export const studyNavigationStyles = StyleSheet.create({
  cover: { minHeight: 112, overflow: 'hidden', borderRadius: 26, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, backgroundColor: '#4683B3' },
  thumb: { width: 88, height: 88, borderRadius: 20, overflow: 'hidden' },
  thumbMascot: { position: 'absolute', left: 14, bottom: 6 },
  coverCopy: { flex: 1, minWidth: 0, gap: 4 },
  tint: { ...StyleSheet.absoluteFill, backgroundImage: 'linear-gradient(90deg, rgba(23,104,161,.68), rgba(64,136,197,.12))' },
  darkTint: { backgroundColor: '#161E3938', backgroundImage: 'linear-gradient(90deg, #14192EE8, #252D5470)' },
  coverTitle: { color: '#FFFFFF', fontSize: 22, lineHeight: 27, fontWeight: '800' },
  coverSubtitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  coverProgress: { marginTop: 5, maxWidth: 205 },
  coverAction: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F8FD', alignItems: 'center', justifyContent: 'center' },
  darkCoverAction: { backgroundColor: '#A7A7E24D' },
  percentage: { fontSize: 14, fontWeight: '800' },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  shortcut: { flex: 1, minHeight: 76, paddingHorizontal: 3, paddingVertical: 9, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 20 },
  shortcutLabel: { fontSize: smallText(11), fontWeight: '600', textAlign: 'center' },
  row: { borderRadius: 22, padding: 10, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10 },
  tile: { width: 42, height: 42, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  thumbnail: { width: 62, height: 43, borderRadius: 9 },
  play: { width: 25, height: 25, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  subtitle: { fontSize: 12 },
  pressed: { opacity: 0.65 },
});
