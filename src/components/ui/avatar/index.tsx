import { Fonts } from "@/constants/theme";
import React, { useId } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { UserIcon } from "../icons";
import { useBaseTheme } from "../use-base-theme";

export interface AvatarColorPair {
  start: string;
  end: string;
}

/**
 * 10 curated avatar background gradients mapped to DB `avatar_color_index` (1..10).
 * High contrast with white initials in both light and dark themes.
 */
export const AVATAR_COLOR_PALETTE: readonly AvatarColorPair[] = [
  { start: "#5B9DF9", end: "#2F6FD6" }, // 1. Blue
  { start: "#7A7EF8", end: "#4F4FD6" }, // 2. Indigo
  { start: "#A87BF7", end: "#7B4AD6" }, // 3. Violet
  { start: "#DF73B5", end: "#B8428A" }, // 4. Pink / Berry
  { start: "#F27474", end: "#CA4444" }, // 5. Coral / Red
  { start: "#F59C5A", end: "#D16B27" }, // 6. Amber / Orange
  { start: "#4DBE8A", end: "#25915F" }, // 7. Emerald
  { start: "#3FBAB0", end: "#1C8E85" }, // 8. Teal
  { start: "#49B6E5", end: "#1E85B8" }, // 9. Sky / Cyan
  { start: "#9B8A7E", end: "#6E5E53" }, // 10. Warm Taupe
] as const;

export interface AvatarProps {
  firstName?: string;
  lastName?: string;
  size?: number;
  /** 1-based color index (1..10) stored in `profiles.avatar_color_index` */
  colorIndex?: number | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * Splits a full name string (e.g. "Олександр Коваленко" or "ТОВ «АгроПром»")
 * into `firstName` and `lastName` parts for the Avatar component.
 */
export function splitFullName(fullName?: string): {
  firstName: string;
  lastName: string;
} {
  if (!fullName) {
    return { firstName: "", lastName: "" };
  }
  const cleaned = fullName.replace(/[«»"'()]/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  return {
    firstName: words[0] ?? "",
    lastName: words[1] ?? "",
  };
}

function getInitials(firstName?: string, lastName?: string): string {
  const first = firstName?.trim() ?? "";
  const last = lastName?.trim() ?? "";

  if (first && last) {
    return `${first[0]}${last[0]}`.toUpperCase();
  }
  if (first) {
    const words = first.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return first.slice(0, 2).toUpperCase();
  }
  if (last) {
    return last.slice(0, 2).toUpperCase();
  }
  return "";
}

export function getAvatarPaletteColor(
  colorIndex: number | null | undefined,
  isDark: boolean,
): AvatarColorPair {
  if (
    typeof colorIndex === "number" &&
    Number.isFinite(colorIndex) &&
    colorIndex >= 1 &&
    colorIndex <= AVATAR_COLOR_PALETTE.length
  ) {
    return AVATAR_COLOR_PALETTE[Math.trunc(colorIndex) - 1];
  }
  return isDark
    ? { start: "#7F848E", end: "#595D66" }
    : { start: "#B4BAC6", end: "#89909E" };
}

export function Avatar({
  firstName,
  lastName,
  size = 44,
  colorIndex,
  style,
}: AvatarProps) {
  const { isDark } = useBaseTheme();
  const gradientId = useId();
  const initials = getInitials(firstName, lastName);

  const { start: gradientStart, end: gradientEnd } = getAvatarPaletteColor(
    colorIndex,
    isDark,
  );

  const fontSize = Math.max(11, Math.round(size * 0.4));
  const iconSize = Math.max(14, Math.round(size * 0.48));

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        style,
      ]}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={gradientStart} />
            <Stop offset="100%" stopColor={gradientEnd} />
          </LinearGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${gradientId})`} />
      </Svg>

      {initials ? (
        <Text
          numberOfLines={1}
          allowFontScaling={false}
          style={[
            styles.initialsText,
            {
              fontSize,
              lineHeight: Math.round(fontSize * 1.15),
            },
          ]}
        >
          {initials}
        </Text>
      ) : (
        <UserIcon size={iconSize} color="#FFFFFF" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  initialsText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontFamily: Fonts?.rounded,
    letterSpacing: 0.3,
    textAlign: "center",
    includeFontPadding: false,
  },
});
