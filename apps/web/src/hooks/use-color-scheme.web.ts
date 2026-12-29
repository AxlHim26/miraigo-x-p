import useMediaQuery from '@mui/material/useMediaQuery';

import { useThemeStore } from '@/features/web/theme/theme-store';

export function useColorScheme() {
  const mode = useThemeStore((state) => state.mode);
  const hasHydrated = useThemeStore((state) => state.hasHydrated);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  return hasHydrated && mode !== 'system' ? mode : prefersDark ? 'dark' : 'light';
}
