import { getBaseColors, BaseThemeColors } from '@/constants/theme';
import { useGluestack } from './gluestack-ui-provider';

export function useBaseTheme(): {
  isDark: boolean;
  colorMode: 'light' | 'dark';
  colors: BaseThemeColors;
} {
  const { colorMode } = useGluestack();
  const isDark = colorMode === 'dark';
  return {
    isDark,
    colorMode,
    colors: getBaseColors(isDark),
  };
}
