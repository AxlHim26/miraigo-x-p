import { paperDark, paperLight } from '@/constants/paper-colors';

export const studyColors = {
  light: {
    background: '#EBEFF5',
    sky: '#EEF1F6',
    wave: '#CFDCEA',
    crest: '#C2D4E9',
    surface: 'rgba(255,255,255,0.75)',
    border: 'rgba(255,255,255,0.86)',
    shadow: 'rgba(31,52,76,0.10)',
    title: '#15191F',
    text: '#222A34',
    secondary: '#535F6E',
    blue: '#245E98',
    icon: '#086FC9',
    iconFill: '#E0EBF6',
    divider: '#DDE4EE',
    track: '#D7E0ED',
    green: '#07835D',
    accent: '#086FC9',
  },
  dark: {
    background: '#141923',
    sky: '#181D27',
    wave: '#26364B',
    crest: '#30445E',
    surface: 'rgba(35,44,58,0.93)',
    border: 'rgba(144,188,234,0.18)',
    shadow: 'rgba(0,0,0,0.20)',
    title: '#EBF5FF',
    text: '#E0ECFA',
    secondary: '#A6BCD5',
    blue: '#89C6FF',
    icon: '#8DC8FF',
    iconFill: '#264A6D',
    divider: '#324D69',
    track: '#3A536E',
    green: '#55DCAD',
    accent: '#8DC8FF',
  },
};

export type StudyColors = typeof studyColors.light;


const fromPaper = (p: typeof paperLight): StudyColors => ({
  background: p.paper, sky: p.paper, wave: p.paperDeep, crest: p.rule, surface: p.paperDeep, border: p.rule, shadow: 'transparent',
  title: p.ink, text: p.ink, secondary: p.inkSoft, blue: p.ai, icon: p.ink, iconFill: p.paperDeep,
  divider: p.rule, track: p.rule, green: p.matsu, accent: p.shu,
});

/** The same keys, drawn as paper and ink: what the practice pages use instead of the blue palette. */
export const studyPaperColors = { light: fromPaper(paperLight), dark: fromPaper(paperDark) };
