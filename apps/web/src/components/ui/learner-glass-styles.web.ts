import { StyleSheet } from 'react-native';

import { learnerStyles as base } from './learner-glass-base-styles';

// Browser look of the shared learner screens, matching the other web pages.
export const learnerStyles = {
  ...base,
  ...StyleSheet.create({
    container: { width: '100%', maxWidth: 1024, gap: 20 },
    title: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
    sectionTitle: { flexShrink: 1, fontSize: 18, lineHeight: 26, fontWeight: '700' },
    panel: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 10 },
    hero: { borderRadius: 24, borderWidth: 1, padding: 24, overflow: 'hidden', gap: 12 },
    control: { minHeight: 42, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  }),
};
