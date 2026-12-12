import { type ImageSource } from "expo-image";
import React, { useEffect, useId } from "react";
import { type ImageProps as RNImageProps, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Defs,
  FeColorMatrix,
  Filter,
  RadialGradient,
  Rect,
  Stop,
  Image as SvgImage,
} from "react-native-svg";
import { Heading } from "../heading";
import { Text } from "../text";
import { useBaseTheme } from "../use-base-theme";

export interface EmptyStateProps {
  image?: ImageSource;
  imageSize?: number;
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  style?: ViewStyle;
}

export function EmptyState({
  image,
  imageSize = 200,
  icon,
  title,
  description,
  action,
  footer,
  style,
}: EmptyStateProps) {
  const { colors, isDark } = useBaseTheme();
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const filterId = `empty-gray-${safeId}`;
  const glowId = `empty-glow-${safeId}`;
  const glowSize = Math.max(imageSize * 2.7, 360);
  const glowColor = isDark ? "#1b1a1d" : "#d6d6d6";
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.95);

  useEffect(() => {
    if (!image) return;
    const easing = Easing.out(Easing.cubic);
    opacity.set(withTiming(1, { duration: 240, easing }));
    scale.set(withTiming(1, { duration: 240, easing }));
  }, [image, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (image) {
    return (
      <Animated.View style={[styles.illustratedContainer, animatedStyle, style]}>
        <View style={styles.glowBackdrop} pointerEvents="none">
          <Svg width={glowSize} height={glowSize} pointerEvents="none">
            <Defs>
              <RadialGradient id={glowId} cx="50%" cy="100%" rx="100%" ry="100%">
                <Stop offset="0%" stopColor={glowColor} stopOpacity={isDark ? 0.8 : 0.65} />
                <Stop offset="38%" stopColor={glowColor} stopOpacity={isDark ? 0.38 : 0.3} />
                <Stop offset="72%" stopColor={glowColor} stopOpacity={isDark ? 0.1 : 0.08} />
                <Stop offset="100%" stopColor={glowColor} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width={glowSize} height={glowSize} fill={`url(#${glowId})`} />
          </Svg>
        </View>
        <View style={styles.illustratedContent}>
          <Svg
            width={imageSize}
            height={imageSize}
            style={{ marginBottom: 8, opacity: isDark ? 0.7 : 1 }}
          >
            <Defs>
              <Filter id={filterId}>
                <FeColorMatrix type="saturate" values={isDark ? 0 : 1} />
              </Filter>
            </Defs>
            <SvgImage
              href={image as RNImageProps["source"]}
              width={imageSize}
              height={imageSize}
              preserveAspectRatio="xMidYMid meet"
              filter={`url(#${filterId})`}
            />
          </Svg>
          <Heading size="lg" style={styles.illustratedTitle}>
            {title}
          </Heading>
          {Boolean(description) && (
            <Text size="sm" subtle style={styles.illustratedDesc}>
              {description}
            </Text>
          )}
          {action ? <View style={styles.illustratedAction}>{action}</View> : null}
        </View>
        {footer ? <View style={styles.illustratedFooter}>{footer}</View> : null}
      </Animated.View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bgSecondary,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
      <Text size="sm" weight="semibold" style={styles.textCenter}>
        {title}
      </Text>
      {Boolean(description) && (
        <Text size="xs" subtle style={styles.textCenter}>
          {description}
        </Text>
      )}
      {action ? <View style={styles.actionSlot}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  illustratedContainer: {
    flexGrow: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  illustratedContent: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginTop: -56,
  },
  glowBackdrop: {
    position: "absolute",
    right: 0,
    bottom: -40,
    left: 0,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  illustratedTitle: {
    textAlign: "center",
    maxWidth: 300,
    lineHeight: 26,
    marginTop: -32,
  },
  illustratedDesc: {
    textAlign: "center",
    maxWidth: 260,
    lineHeight: 20,
    marginTop: 4,
    opacity: 0.75,
  },
  illustratedAction: {
    marginTop: 22,
  },
  illustratedFooter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  container: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 28,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 1,
    gap: 6,
  },
  iconSlot: {
    marginBottom: 4,
  },
  textCenter: {
    textAlign: "center",
  },
  actionSlot: {
    marginTop: 8,
  },
});
