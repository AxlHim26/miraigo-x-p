import { StyleSheet } from 'react-native';

import { studyScreenStyles as base } from './study-screen-base-styles';

// Browser look of the shared study screens: the wide, left-aligned layout used by
// the other web pages. Behaviour stays in study-screen.tsx.
const column = { width: '100%', maxWidth: 1024, alignSelf: 'center' } as const;

export const studyScreenStyles = {
  ...base,
  ...StyleSheet.create({
    header: { ...column, minHeight: 56, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
    homeHeader: { minHeight: 64 },
    headerTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
    centered: { fontSize: 30, textAlign: 'left' },
    largeTitle: { fontSize: 30, lineHeight: 36 },
    subtitle: { textAlign: 'left' },
    headerSpacer: { width: 0 },
    backRow: { ...column },
    backLink: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8 },
    hint: { fontSize: 14, fontWeight: '400' },
    body: { ...column, paddingBottom: 32, gap: 16 },
    footer: { ...column, paddingTop: 8 },
    panel: { borderWidth: 1, borderRadius: 24, padding: 20, gap: 12 },
    iconButton: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
    sectionTitle: { fontSize: 18, fontWeight: '700' },
    paragraph: { fontSize: 14, lineHeight: 21 },
    pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    pill: { minHeight: 36, paddingHorizontal: 16, paddingVertical: 6, borderWidth: 1, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    pillText: { fontSize: 14, textAlign: 'center', fontWeight: '600' },
    action: { alignSelf: 'flex-start', minWidth: 180, minHeight: 42, paddingHorizontal: 18, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12 },
  }),
};
