import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { GluestackUIProvider, useBaseTheme } from "@/components/ui";
import { BasePalette } from "@/constants/theme";
import { AppDataProvider } from "@/context/app-data-context";
import { RoleProvider } from "@/context/role-context";
import { ToastProvider } from "@/context/toast-context";
import { usePushNotifications } from "@/hooks/use-push-notifications";

SplashScreen.preventAutoHideAsync();

function PushNotificationsRegistrar() {
  usePushNotifications();
  return null;
}

const LightNavigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: BasePalette.light.bg,
    card: BasePalette.light.card,
  },
};

const DarkNavigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: BasePalette.dark.bg,
    card: BasePalette.dark.card,
  },
};

function RootNavigator() {
  const { isDark } = useBaseTheme();

  return (
    <ThemeProvider value={isDark ? DarkNavigationTheme : LightNavigationTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: isDark
              ? BasePalette.dark.bg
              : BasePalette.light.bg,
          },
        }}
      />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      })
  );

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <GluestackUIProvider mode="system">
          <ToastProvider>
            <RoleProvider>
              <AppDataProvider>
                <PushNotificationsRegistrar />
                <RootNavigator />
              </AppDataProvider>
            </RoleProvider>
          </ToastProvider>
        </GluestackUIProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
