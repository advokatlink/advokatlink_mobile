import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';
import { GluestackUIProvider } from '@/components/ui';
import { RoleProvider } from '@/context/role-context';
import { AppDataProvider } from '@/context/app-data-context';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <GluestackUIProvider mode={isDark ? 'dark' : 'light'}>
      <RoleProvider>
        <AppDataProvider>
          <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: isDark ? '#0F172A' : '#F8FAFC' },
              }}
            />
          </ThemeProvider>
        </AppDataProvider>
      </RoleProvider>
    </GluestackUIProvider>
  );
}
