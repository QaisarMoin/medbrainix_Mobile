import { useColorScheme } from 'react-native';

import { getColors, shadows, type ColorScheme } from '@/constants/theme';
import { useUiStore } from '@/store/uiStore';

export const useAppTheme = () => {
  const systemScheme = useColorScheme();
  const preference = useUiStore((state) => state.themePreference);

  const scheme: ColorScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  return {
    scheme,
    isDark: scheme === 'dark',
    colors: getColors(scheme),
    shadows: shadows(scheme),
  };
};