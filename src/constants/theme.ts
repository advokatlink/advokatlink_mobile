/**
 * Base design tokens for Light and Dark modes.
 * Warm off-white / charcoal neutrals, crisp hairline borders, and Base semantic tag colors.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const BasePalette = {
  light: {
    // Surfaces
    bg: '#FFFFFF',
    bgSecondary: '#F7F6F3',
    bgTertiary: '#EFEFED',
    bgHover: '#F1F1EF',
    card: '#FFFFFF',
    cardSubtle: '#F7F6F3',
    inputBg: '#F7F6F3',

    // Borders
    border: '#E9E9E7',
    borderStrong: '#DFDFDC',

    // Text
    text: '#37352F',
    textSecondary: '#787774',
    textTertiary: '#9B9A97',
    textInverse: '#FFFFFF',

    // Brand / Accent
    accent: '#2383E2',
    accentPressed: '#1B6EC2',
    accentBg: '#E7F3F8',
    ink: '#37352F',
    inkPressed: '#262520',

    // Base Semantic Tags & Callouts
    tags: {
      info: { bg: '#E7F3F8', text: '#2383E2', border: '#C7E2F0' },
      success: { bg: '#EDF3EC', text: '#448361', border: '#CBE0C9' },
      warning: { bg: '#FAEBDD', text: '#D9730D', border: '#F0D4B8' },
      error: { bg: '#FDEBEC', text: '#D44C47', border: '#F3C7C9' },
      muted: { bg: '#F1F1EF', text: '#787774', border: '#E3E2DF' },
      purple: { bg: '#F6F3F9', text: '#9065B0', border: '#E1D6EC' },
      yellow: { bg: '#FBF3DB', text: '#CB912F', border: '#EEDCA3' },
    },
  },
  dark: {
    // Surfaces
    bg: '#191919',
    bgSecondary: '#202020',
    bgTertiary: '#2A2A2A',
    bgHover: '#2C2C2C',
    card: '#202020',
    cardSubtle: '#252525',
    inputBg: '#252525',

    // Borders
    border: '#2F2F2F',
    borderStrong: '#3C3C3C',

    // Text
    text: '#E3E3E3',
    textSecondary: '#9B9B9B',
    textTertiary: '#6B6B6B',
    textInverse: '#191919',

    // Brand / Accent
    accent: '#529CCA',
    accentPressed: '#3F86B5',
    accentBg: '#1D282E',
    ink: '#E3E3E3',
    inkPressed: '#CCCCCC',

    // Base Semantic Tags & Callouts
    tags: {
      info: { bg: '#1D282E', text: '#529CCA', border: '#2A3B45' },
      success: { bg: '#242B26', text: '#4DAB9A', border: '#2F3D34' },
      warning: { bg: '#36291F', text: '#FFA344', border: '#4A3728' },
      error: { bg: '#362422', text: '#FF7369', border: '#4B312E' },
      muted: { bg: '#2F2F2F', text: '#9B9B9B', border: '#3B3B3B' },
      purple: { bg: '#2A2430', text: '#9A6DD7', border: '#3A3142' },
      yellow: { bg: '#372E20', text: '#FFDC49', border: '#4B3F2B' },
    },
  },
} as const;

export type BaseThemeColors = (typeof BasePalette)['light'] | (typeof BasePalette)['dark'];

export function getBaseColors(isDark: boolean): BaseThemeColors {
  return isDark ? BasePalette.dark : BasePalette.light;
}

export const Colors = {
  light: {
    text: BasePalette.light.text,
    background: BasePalette.light.bg,
    backgroundElement: BasePalette.light.bgSecondary,
    backgroundSelected: BasePalette.light.bgTertiary,
    textSecondary: BasePalette.light.textSecondary,
  },
  dark: {
    text: BasePalette.dark.text,
    background: BasePalette.dark.bg,
    backgroundElement: BasePalette.dark.bgSecondary,
    backgroundSelected: BasePalette.dark.bgTertiary,
    textSecondary: BasePalette.dark.textSecondary,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
