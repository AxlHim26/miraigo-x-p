import { Platform } from 'react-native';

import { useLearnerPalette } from '@/components/ui/learner-glass';

/**
 * 紙と墨 — washi and sumi. Every JLPT screen draws from this one set: warm paper, black ink,
 * hairline rules, and a single vermilion (朱) used the way a seal is, sparingly and for what matters.
 */
const light = {
  paper: '#F6F1E7',
  paperDeep: '#ECE4D3',
  ink: '#1E1B16',
  inkSoft: '#6A6357',
  rule: '#D3C9B4',
  shu: '#B8392B',      // 朱: the seal, the current question, wrong answers
  ai: '#2E4468',       // 藍: links and the neutral accent
  matsu: '#3B6B4B',    // 松: right answers
  onInk: '#F6F1E7',
};
const dark = {
  paper: '#16140F',
  paperDeep: '#1F1C16',
  ink: '#EFE7D6',
  inkSoft: '#A39A88',
  rule: '#3A352B',
  shu: '#E67562',
  ai: '#9DB2D8',
  matsu: '#86BB98',
  onInk: '#16140F',
};

export type JlptTheme = typeof light & { dark: boolean };

export function useJlptTheme(): JlptTheme {
  const { dark: isDark } = useLearnerPalette();
  return { ...(isDark ? dark : light), dark: isDark };
}

/** A serif (Mincho) for Japanese and for headings; the UI chrome keeps the system sans. */
export const SERIF = Platform.select({
  ios: 'Hiragino Mincho ProN',
  android: 'serif',
  default: '"Noto Serif JP", "Hiragino Mincho ProN", serif',
}) as string;

/** Kanji numerals for the order of sections: 一 二 三 …  */
export const KANJI_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
/** Circled numerals for answer options, as printed on JLPT papers. */
export const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥'];

/** The paper and its top safe area, for the shell, which cannot call hooks per screen. */
export const PAPER = { light: light.paper, dark: dark.paper };
