import { getBaseColors, BaseThemeColors } from '@/constants/theme';
import { GluestackThemeMode, useGluestack } from './gluestack-ui-provider';

export function useBaseTheme(): {
  isDark: boolean;
  colorMode: 'light' | 'dark';
  themePreference: GluestackThemeMode;
  setThemePreference: (mode: GluestackThemeMode) => void;
  colors: BaseThemeColors;
} {
  const { colorMode, themePreference, setThemePreference } = useGluestack();
  const isDark = colorMode === 'dark';
  return {
    isDark,
    colorMode,
    themePreference,
    setThemePreference,
    colors: getBaseColors(isDark),
  };
}
