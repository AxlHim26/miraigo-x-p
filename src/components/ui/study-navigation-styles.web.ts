import { StyleSheet } from 'react-native';

import { studyNavigationStyles as base } from './study-navigation-base-styles';

// Browser look: flat cards with left-aligned content instead of phone tiles.
export const studyNavigationStyles = {
  ...base,
  ...StyleSheet.create({
    cover: { minHeight: 120, overflow: 'hidden', borderRadius: 24, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 20, padding: 24 },
    coverTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
    coverSubtitle: { fontSize: 14 },
    coverProgress: { marginTop: 8, maxWidth: 360 },
    percentage: { fontSize: 14, fontWeight: '700' },
    shortcut: { flexGrow: 1, flexBasis: 180, minHeight: 64, paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12, borderRadius: 16, borderWidth: 1 },
    shortcutLabel: { fontSize: 14, fontWeight: '600' },
    row: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 14, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 16 },
    rowTitle: { fontSize: 16, fontWeight: '600' },
    subtitle: { fontSize: 13 },
  }),
};
