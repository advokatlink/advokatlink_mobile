import { Fonts } from "@/constants/theme";
import React, { useId } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { UserIcon } from "../icons";
import { useBaseTheme } from "../use-base-theme";

export interface AvatarProps {
  firstName?: string;
  lastName?: string;
  size?: number;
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

export function Avatar({
  firstName,
  lastName,
  size = 44,
  style,
}: AvatarProps) {
  const { isDark } = useBaseTheme();
  const gradientId = useId();
  const initials = getInitials(firstName, lastName);

  // Subtle iOS Contacts monogram gradient (top lighter -> bottom slightly deeper)
  const gradientStart = isDark ? "#7F848E" : "#B4BAC6";
  const gradientEnd = isDark ? "#595D66" : "#89909E";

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
