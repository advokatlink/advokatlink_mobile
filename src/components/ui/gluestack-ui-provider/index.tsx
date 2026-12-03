import React, { createContext, useContext } from 'react';
import { useColorScheme, View, StyleSheet } from 'react-native';
import { BasePalette } from '@/constants/theme';

export type GluestackThemeMode = 'light' | 'dark' | 'system';

interface GluestackContextType {
  colorMode: 'light' | 'dark';
}

const GluestackContext = createContext<GluestackContextType>({
  colorMode: 'light',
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
  const activeMode: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  return (
    <GluestackContext.Provider value={{ colorMode: activeMode }}>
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
