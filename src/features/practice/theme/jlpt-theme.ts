import { Platform } from 'react-native';

import { useLearnerPalette } from '@/components/ui/learner-glass';
import { paperDark, paperLight } from '@/constants/paper-colors';

/**
 * 紙と墨 — washi and sumi. Every JLPT screen draws from this one set: warm paper, black ink,
 * hairline rules, and a single vermilion (朱) used the way a seal is, sparingly and for what matters.
 */
const light = paperLight;
const dark = paperDark;

export type JlptTheme = typeof paperLight & { dark: boolean };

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
