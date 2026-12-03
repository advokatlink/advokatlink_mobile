import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { GluestackUIProvider } from "@/components/ui";
import { AppDataProvider } from "@/context/app-data-context";
import { RoleProvider } from "@/context/role-context";
import { ToastProvider } from "@/context/toast-context";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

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
    <QueryClientProvider client={queryClient}>
      <GluestackUIProvider mode={isDark ? "dark" : "light"}>
        <ToastProvider>
          <RoleProvider>
            <AppDataProvider>
              <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: {
                      backgroundColor: isDark ? "#191919" : "#FFFFFF",
                    },
                  }}
                />
              </ThemeProvider>
            </AppDataProvider>
          </RoleProvider>
        </ToastProvider>
      </GluestackUIProvider>
    </QueryClientProvider>
  );
}
