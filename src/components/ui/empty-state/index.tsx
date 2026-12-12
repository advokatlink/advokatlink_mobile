import { type ImageSource } from "expo-image";
import React, { useId } from "react";
import {
  type ImageProps as RNImageProps,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, {
  Defs,
  FeColorMatrix,
  Filter,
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
  style?: ViewStyle;
}

export function EmptyState({
  image,
  imageSize = 200,
  icon,
  title,
  description,
  action,
  style,
}: EmptyStateProps) {
  const { colors } = useBaseTheme();
  const rawId = useId();
  const filterId = `empty-gray-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  if (image) {
    return (
      <Animated.View
        entering={FadeInDown.duration(260)}
        style={[styles.illustratedContainer, style]}
      >
        <Svg
          width={imageSize}
          height={imageSize}
          style={{ marginBottom: 12 }}
        >
          <Defs>
            <Filter id={filterId}>
              <FeColorMatrix type="saturate" values={0} />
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
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  illustratedTitle: {
    textAlign: "center",
    maxWidth: 300,
    lineHeight: 26,
    marginTop: -32,
  },
  illustratedDesc: {
    textAlign: "center",
    maxWidth: 300,
    lineHeight: 20,
    marginTop: 8,
  },
  illustratedAction: {
    marginTop: 22,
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
