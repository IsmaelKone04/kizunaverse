import type { ThemeKey } from '@/types';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  textMuted: string;
  success: string;
  danger: string;
  warning: string;
  border: string;
  onPrimary: string;
}

export interface Theme {
  key: ThemeKey;
  name: string;
  colors: ThemeColors;
  /** Background gradient (top → bottom). */
  gradient: [string, string, ...string[]];
  /** Neon glow color used for shadows / borders. */
  glow: string;
  /** Subtle decorative emoji shown faintly in some backgrounds. */
  motif: string;
}

/** Spacing / radius / typography scale shared across all themes. */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const FONT_SIZE = {
  // 12 px was carrying real information — "Réponse envoyée", warnings, the
  // ping. At arm's length in a noisy room that is not readable.
  xs: 13,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 26,
  xxl: 34,
  xxxl: 48,
} as const;
