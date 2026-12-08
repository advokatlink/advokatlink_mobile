import { APP_NAME } from "@/constants/app";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from "react-native";

/**
 * Налаштування сплеш-екрану — можна легко відредагувати під ваш бренд:
 * логотип, назву, підзаголовок, кольори та тривалість показу.
 */
export const SPLASH_CONFIG = {
  title: APP_NAME,
  subtitle: "Особистий кабінет клієнта та адвоката",
  footerText: "Захищений правовий простір",
  bgLight: "#0F172A",
  bgDark: "#020617",
  accentColor: "#2563EB",
  minDisplayMs: 1200,
};

interface AppSplashScreenProps {
  isDark?: boolean;
  statusText?: string;
}

export function AppSplashScreen({
  isDark = false,
  statusText = "Завантаження…",
}: AppSplashScreenProps) {
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(0.92));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? SPLASH_CONFIG.bgDark : SPLASH_CONFIG.bgLight },
      ]}
    >
      <Animated.View
        style={[
          styles.centerBlock,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* Емблема / плейсхолдер логотипу — замініть на <Image source={...} /> за потреби */}
        <View
          style={[
            styles.logoBadge,
            { backgroundColor: SPLASH_CONFIG.accentColor },
          ]}
        >
          <Text style={styles.logoMonogram}>⚖️</Text>
        </View>

        <Text style={styles.title}>{SPLASH_CONFIG.title}</Text>
        <Text style={styles.subtitle}>{SPLASH_CONFIG.subtitle}</Text>

        <View style={styles.loaderRow}>
          <ActivityIndicator size="small" color="#93C5FD" />
          <Text style={styles.statusText}>{statusText}</Text>
        </View>
      </Animated.View>

      <Text style={styles.footer}>{SPLASH_CONFIG.footerText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  centerBlock: {
    alignItems: "center",
  },
  logoBadge: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
    shadowColor: "#2563EB",
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  logoMonogram: {
    fontSize: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.4,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center",
  },
  loaderRow: {
    marginTop: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusText: {
    fontSize: 13,
    color: "#CBD5E1",
  },
  footer: {
    position: "absolute",
    bottom: 36,
    fontSize: 12,
    color: "#64748B",
    letterSpacing: 0.3,
  },
});
