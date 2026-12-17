import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { studyColors } from '@/constants/study-colors';
import { AppProviders } from '@/core/providers/app-providers';
import { env } from '@/core/config/env';
import { SessionWatcher } from '@/features/auth/components/session-watcher';
import { useColorScheme } from '@/hooks/use-color-scheme';

SplashScreen.preventAutoHideAsync();

const learnerDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: studyColors.dark.background,
    card: studyColors.dark.surface,
    text: studyColors.dark.title,
    primary: studyColors.dark.icon,
    border: studyColors.dark.divider,
  },
};

export const unstable_settings = {
  initialRouteName: env.demoMode || env.autoLogin ? '(learner)' : 'login',
};

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === 'dark' ? learnerDarkTheme : DefaultTheme}>
        <AppProviders>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          <AnimatedSplashOverlay />
          <SessionWatcher />
          <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom', animationDuration: 260 }}>
            <Stack.Screen name="(learner)" />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
            <Stack.Screen name="verify-email" />
          </Stack>
        </AppProviders>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
