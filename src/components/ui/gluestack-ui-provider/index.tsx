import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { BasePalette } from '@/constants/theme';

export type GluestackThemeMode = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'app_theme_preference';

function isValidThemeMode(value: string | null): value is GluestackThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

interface GluestackContextType {
  colorMode: 'light' | 'dark';
  themePreference: GluestackThemeMode;
  setThemePreference: (nextMode: GluestackThemeMode) => void;
}

const GluestackContext = createContext<GluestackContextType>({
  colorMode: 'light',
  themePreference: 'system',
  setThemePreference: () => {},
});

export function useGluestack() {
  return useContext(GluestackContext);
}

interface GluestackUIProviderProps {
  mode?: GluestackThemeMode;
  children: React.ReactNode;
}

export function GluestackUIProvider({ mode = 'system', children }: GluestackUIProviderProps) {
  const systemScheme = useColorScheme();
  const [themePreference, setThemePreferenceState] = useState<GluestackThemeMode>(mode);

  useEffect(() => {
    let mounted = true;
    const loadSavedTheme = async () => {
      try {
        const stored =
          Platform.OS === 'web'
            ? typeof window !== 'undefined'
              ? window.localStorage.getItem(THEME_STORAGE_KEY)
              : null
            : await SecureStore.getItemAsync(THEME_STORAGE_KEY);
        if (mounted && isValidThemeMode(stored)) {
          setThemePreferenceState(stored);
        }
      } catch {
        // Ignore storage read errors and fall back to default mode
      }
    };
    void loadSavedTheme();
    return () => {
      mounted = false;
    };
  }, []);

  const setThemePreference = useCallback((nextMode: GluestackThemeMode) => {
    setThemePreferenceState(nextMode);
    if (Platform.OS === 'web') {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextMode);
      } catch {
        // Ignore storage write errors
      }
    } else {
      void SecureStore.setItemAsync(THEME_STORAGE_KEY, nextMode).catch(() => {});
    }
  }, []);

  const activeMode: 'light' | 'dark' =
    themePreference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  return (
    <GluestackContext.Provider
      value={{
        colorMode: activeMode,
        themePreference,
        setThemePreference,
      }}>
      <View style={[styles.container, activeMode === 'dark' ? styles.dark : styles.light]}>
        {children}
      </View>
    </GluestackContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  light: {
    backgroundColor: BasePalette.light.bg,
  },
  dark: {
    backgroundColor: BasePalette.dark.bg,
  },
});
