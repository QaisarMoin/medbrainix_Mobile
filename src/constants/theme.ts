import { Platform } from 'react-native';

export const palette = {
  brand: {
    50: '#f2faf9',
    100: '#d7f0ef',
    200: '#afe0de',
    300: '#7ac9c6',
    400: '#4db5b0',
    500: '#41b6b0',
    600: '#2b908b',
    700: '#267370',
    800: '#235c5a',
    900: '#204d4b',
    950: '#0f2e2d',
  },
  indigo: { 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5' },
  violet: { 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed' },
  emerald: { 50: '#ecfdf5', 500: '#10b981', 600: '#059669', 700: '#047857' },
  amber: { 50: '#fffbeb', 500: '#f59e0b', 600: '#d97706', 700: '#b45309' },
  rose: { 50: '#fff1f2', 500: '#f43f5e', 600: '#e11d48', 700: '#be123c' },
  sky: { 50: '#f0f9ff', 500: '#0ea5e9', 600: '#0284c7' },
  slate: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e0',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
  },
  zinc: {
    50: '#fafafa',
    100: '#f4f4f5',
    200: '#e4e4e7',
    300: '#d4d4d8',
    400: '#a1a1aa',
    500: '#71717a',
    600: '#52525b',
    700: '#3f3f46',
    800: '#27272a',
    900: '#18181b',
    950: '#121214',
  },
  white: '#ffffff',
  black: '#000000',
};

export type ColorScheme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceAlt: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  input: string;
  star: string;
}

const lightColors: ThemeColors = {
  background: '#f6f8fa',
  backgroundAlt: '#eef4f4',
  surface: '#ffffff',
  surfaceAlt: '#f8fafc',
  surfaceMuted: '#f1f5f9',
  border: '#e2e8f0',
  borderStrong: '#cbd5e0',
  text: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  textInverse: '#ffffff',
  primary: palette.brand[600],
  primaryDark: palette.brand[800],
  primarySoft: palette.brand[50],
  primaryText: palette.brand[700],
  accent: palette.violet[500],
  accentSoft: '#f3e8ff',
  danger: palette.rose[600],
  dangerSoft: palette.rose[50],
  success: palette.emerald[600],
  successSoft: palette.emerald[50],
  warning: palette.amber[600],
  warningSoft: palette.amber[50],
  info: palette.sky[600],
  infoSoft: palette.sky[50],
  overlay: 'rgba(15, 23, 42, 0.55)',
  input: '#ffffff',
  star: palette.amber[500],
};

const darkColors: ThemeColors = {
  background: palette.zinc[900],
  backgroundAlt: '#1c1c20',
  surface: palette.zinc[800],
  surfaceAlt: '#2f2f33',
  surfaceMuted: '#212125',
  border: palette.zinc[700],
  borderStrong: '#52525b',
  text: palette.zinc[100],
  textSecondary: '#c4c4cc',
  textMuted: '#8f8f9a',
  textInverse: palette.zinc[900],
  primary: palette.brand[400],
  primaryDark: palette.brand[600],
  primarySoft: 'rgba(65, 182, 176, 0.14)',
  primaryText: palette.brand[300],
  accent: palette.violet[400],
  accentSoft: 'rgba(139, 92, 246, 0.18)',
  danger: '#fb7185',
  dangerSoft: 'rgba(244, 63, 94, 0.16)',
  success: '#34d399',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  warning: '#fbbf24',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  info: '#38bdf8',
  infoSoft: 'rgba(14, 165, 233, 0.16)',
  overlay: 'rgba(0, 0, 0, 0.65)',
  input: palette.zinc[950],
  star: '#fbbf24',
};

export const getColors = (scheme: ColorScheme): ThemeColors =>
  scheme === 'dark' ? darkColors : lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

export const fontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
} as const;

export const fontSize = {
  xs: 11,
  sm: 12,
  md: 14,
  base: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  display: 30,
} as const;

export const shadows = (scheme: ColorScheme) =>
  scheme === 'dark'
    ? {
        card: {
          shadowColor: '#000',
          shadowOpacity: 0.35,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 4,
        },
        floating: {
          shadowColor: '#000',
          shadowOpacity: 0.5,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 12 },
          elevation: 10,
        },
      }
    : {
        card: {
          shadowColor: '#0f172a',
          shadowOpacity: 0.06,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
          elevation: 2,
        },
        floating: {
          shadowColor: '#0f172a',
          shadowOpacity: 0.14,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 10 },
          elevation: 8,
        },
      };

export const STATUS_COLORS = {
  active: { bg: '#ecfdf5', fg: '#047857', dot: '#10b981' },
  stable: { bg: '#eff6ff', fg: '#1d4ed8', dot: '#3b82f6' },
  critical: { bg: '#fff1f2', fg: '#be123c', dot: '#f43f5e' },
  inactive: { bg: '#f4f4f5', fg: '#71717a', dot: '#a1a1aa' },
} as const;

export const QUEUE_STATUS_COLORS: Record<
  string,
  { bg: string; fg: string; label: string }
> = {
  in: { bg: '#eef2ff', fg: '#4338ca', label: 'Waiting' },
  'in progress': { bg: '#f3e8ff', fg: '#7e22ce', label: 'In progress' },
  completed: { bg: '#ecfdf5', fg: '#047857', label: 'Completed' },
  hold: { bg: '#fffbeb', fg: '#b45309', label: 'On hold' },
  cancelled: { bg: '#fff1f2', fg: '#be123c', label: 'Cancelled' },
};

export const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

export const monoFont = Platform.select({
  ios: fontFamily.mono,
  android: fontFamily.mono,
  default: fontFamily.mono,
});