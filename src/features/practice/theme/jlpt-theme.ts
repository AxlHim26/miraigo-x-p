import { useLearnerPalette } from '@/components/ui/learner-glass';

/**
 * The JLPT screens use the app's own look: the same cool grey-blue ground, white cards, system font and blue
 * accent as the other tabs, with the navy exam bar and amber call to action from the exam mock-up.
 */
const light = {
  bg: '#EBEFF5',
  surface: '#FFFFFF',
  surfaceAlt: '#EFF6FF',
  ink: '#15191F',
  soft: '#535F6E',
  rule: '#DDE4EE',
  accent: '#2563EB',
  onAccent: '#FFFFFF',
  bad: '#DC2626',
  badSurface: '#FEE2E2',
  good: '#059669',
  goodSurface: '#D1FAE5',
  note: '#FFFBEB',
  noteRule: '#FDE68A',
  noteInk: '#78350F',
  paper: '#FAF8F5',
  paperRule: '#EDE7DD',
};
const dark = {
  bg: '#141923',
  surface: '#232C3A',
  surfaceAlt: '#172554',
  ink: '#EBF5FF',
  soft: '#A6BCD5',
  rule: '#324D69',
  accent: '#60A5FA',
  onAccent: '#0B1220',
  bad: '#FF8F86',
  badSurface: '#451A1A',
  good: '#55DCAD',
  goodSurface: '#0F3D2E',
  note: '#2A2410',
  noteRule: '#5C4A12',
  noteInk: '#FEF3C7',
  paper: '#2B2A27',
  paperRule: '#3D3A34',
};

export const NAVY = '#1E293B';
export const NAVY_DEEP = '#0F172A';
export const AMBER = '#F59E0B';
export const ON_AMBER = '#1F1300';

export type JlptTheme = typeof light & { dark: boolean };

export function useJlptTheme(): JlptTheme {
  const { dark: isDark } = useLearnerPalette();
  return { ...(isDark ? dark : light), dark: isDark };
}

/** The exam bar colour, for the shell's status-bar area, which cannot call hooks per screen. */
export const EXAM_BAR = { light: NAVY, dark: NAVY_DEEP };
