import { useTheme } from "@mui/material/styles";

export type LevelTone = { solid: string; deep: string; soft: string; line: string };

// Warm "chàm" tones: one hue per JLPT level, shared by the roadmap and the learning screens.
export const lightTones: Record<string, LevelTone> = {
  N5: { solid: "#B4585C", deep: "#8E3B40", soft: "#F8E7E6", line: "#D99A9C" },
  N4: { solid: "#7A5644", deep: "#5E3F30", soft: "#F2E9E3", line: "#B39A8C" },
  N3: { solid: "#B0703A", deep: "#80501F", soft: "#F6ECDF", line: "#D6AE85" },
  N2: { solid: "#C2412F", deep: "#972F21", soft: "#F9E6E2", line: "#E29C90" },
  N1: { solid: "#80868F", deep: "#575C64", soft: "#EEF0F2", line: "#B9BEC5" },
};

export const darkTones: Record<string, LevelTone> = {
  N5: { solid: "#C9686C", deep: "#E39A9D", soft: "#3A2627", line: "#9C5A5D" },
  N4: { solid: "#9A7461", deep: "#C9A693", soft: "#33291F", line: "#7A5E50" },
  N3: { solid: "#C28248", deep: "#E0AC78", soft: "#3A2E1E", line: "#946538" },
  N2: { solid: "#D4604D", deep: "#EE9585", soft: "#3D2420", line: "#A04B3D" },
  N1: { solid: "#8E949C", deep: "#BCC1C8", soft: "#2E3033", line: "#6B7078" },
};

const hexToRgb = (hex: string) => {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
};

export const withAlpha = (hex: string, alpha: number) => `rgba(${hexToRgb(hex)}, ${alpha})`;

export function useLevelTone(level: string) {
  const isDark = useTheme().palette.mode === "dark";
  const tones = isDark ? darkTones : lightTones;
  return { tone: tones[level] ?? lightTones.N5!, isDark };
}
