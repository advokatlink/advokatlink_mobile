import React, { useLayoutEffect, useRef } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export type ScreenTransitionVariant = "fade" | "slide" | "back" | "modal";

export interface ScreenTransitionProps {
  /** Change this key whenever the screen changes to trigger the transition */
  screenKey: string;
  variant?: ScreenTransitionVariant;
  /** Optional navigation group + depth for automatic forward / back transitions */
  group?: string;
  depth?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const EASE_OUT = Easing.out(Easing.cubic);

export function ScreenTransition({
  screenKey,
  variant,
  depth,
  style,
  children,
}: ScreenTransitionProps) {
  const prevRef = useRef<{ key: string; depth: number | undefined }>({
    key: screenKey,
    depth,
  });

  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);

  useLayoutEffect(() => {
    const prev = prevRef.current;
    if (prev.key === screenKey) {
      prev.depth = depth;
      return;
    }

    const resolvedVariant: ScreenTransitionVariant =
      depth !== undefined && prev.depth !== undefined
        ? depth > prev.depth
          ? "slide"
          : depth < prev.depth
            ? "back"
            : (variant ?? "fade")
        : (variant ?? "fade");

    prevRef.current = { key: screenKey, depth };

    if (resolvedVariant === "slide") {
      scale.set(1);
      opacity.set(0);
      translateX.set(36);

      opacity.set(withTiming(1, { duration: 240, easing: EASE_OUT }));
      translateX.set(withTiming(0, { duration: 240, easing: EASE_OUT }));
      return;
    }

    // Center appear (fade + subtle zoom from center) for back, modal, and tab transitions
    translateX.set(0);
    opacity.set(0);
    scale.set(0.95);

    opacity.set(withTiming(1, { duration: 220, easing: EASE_OUT }));
    scale.set(withTiming(1, { duration: 220, easing: EASE_OUT }));
  }, [screenKey, depth, variant, opacity, scale, translateX]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.container, animatedStyle, style]}>
      <View key={screenKey} style={styles.container}>
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
