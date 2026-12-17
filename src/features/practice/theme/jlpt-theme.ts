import { useLearnerPalette } from '@/components/ui/learner-glass';

/**
 * The JLPT screens use the app's own look: the same warm cream ground, white cards, system font and brown
 * accent as the other tabs, with the dark exam bar and amber call to action from the exam mock-up.
 */
const light = {
  bg: '#FDF3E7',
  surface: '#FFFFFF',
  surfaceAlt: '#F8E4C8',
  ink: '#4A3329',
  soft: '#6F574C',
  rule: '#EBDCC8',
  accent: '#7B5238',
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
  bg: '#1F1814',
  surface: '#2B221C',
  surfaceAlt: '#3A2B22',
  ink: '#FBEFE0',
  soft: '#D9C3AC',
  rule: '#4A392D',
  accent: '#F0B987',
  onAccent: '#2A1B10',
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

export const NAVY = '#4A3329';
export const NAVY_DEEP = '#2A1F19';
export const AMBER = '#F59E0B';
export const ON_AMBER = '#1F1300';

export type JlptTheme = typeof light & { dark: boolean };

export function useJlptTheme(): JlptTheme {
  const { dark: isDark } = useLearnerPalette();
  return { ...(isDark ? dark : light), dark: isDark };
}

/** The exam bar colour, for the shell's status-bar area, which cannot call hooks per screen. */
export const EXAM_BAR = { light: NAVY, dark: NAVY_DEEP };
