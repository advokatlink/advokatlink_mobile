import React from "react";
import { StyleProp, StyleSheet, ViewStyle } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
} from "react-native-reanimated";

export type ScreenTransitionVariant = "fade" | "slide" | "back" | "modal";

export interface ScreenTransitionProps {
  /** Change this key whenever the screen changes to trigger the transition */
  screenKey: string;
  variant?: ScreenTransitionVariant;
  /** Optional navigation group + depth for automatic slide-forward / slide-back transitions */
  group?: string;
  depth?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const EASE_OUT = Easing.out(Easing.cubic);

const lastStateByGroup = new Map<
  string,
  { key: string; depth: number; variant: ScreenTransitionVariant }
>();

function resolveVariant(
  screenKey: string,
  explicitVariant: ScreenTransitionVariant | undefined,
  group: string | undefined,
  depth: number | undefined,
): ScreenTransitionVariant {
  if (!group || depth === undefined) {
    return explicitVariant ?? "fade";
  }

  const prev = lastStateByGroup.get(group);
  if (!prev) {
    const initial = explicitVariant ?? "fade";
    lastStateByGroup.set(group, { key: screenKey, depth, variant: initial });
    return initial;
  }

  if (prev.key === screenKey) {
    return prev.variant;
  }

  const nextVariant: ScreenTransitionVariant =
    depth > prev.depth
      ? "slide"
      : depth < prev.depth
        ? "back"
        : (explicitVariant ?? "fade");

  lastStateByGroup.set(group, { key: screenKey, depth, variant: nextVariant });
  return nextVariant;
}

export function ScreenTransition({
  screenKey,
  variant,
  group,
  depth,
  style,
  children,
}: ScreenTransitionProps) {
  const resolvedVariant = resolveVariant(screenKey, variant, group, depth);

  const entering =
    resolvedVariant === "slide"
      ? FadeInRight.duration(260)
          .easing(EASE_OUT)
          .withInitialValues({
            opacity: 0,
            transform: [{ translateX: 64 }],
          })
      : resolvedVariant === "back"
        ? FadeInLeft.duration(240)
            .easing(EASE_OUT)
            .withInitialValues({
              opacity: 0,
              transform: [{ translateX: -64 }],
            })
        : resolvedVariant === "modal"
          ? FadeInDown.duration(250).easing(EASE_OUT)
          : FadeIn.duration(200).easing(EASE_OUT);

  return (
    <Animated.View
      key={screenKey}
      entering={entering}
      style={[styles.container, style]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
