import { StyleSheet, View, ViewProps } from "react-native";
import { getBaseColors } from "@/constants/theme";
import { useGluestack } from "../gluestack-ui-provider";

export interface CardProps extends ViewProps {
  size?: "sm" | "md" | "lg";
  variant?: "elevated" | "outline" | "ghost" | "filled";
}

export function Card({
  size = "md",
  variant = "filled",
  style,
  children,
  ...props
}: CardProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const c = getBaseColors(isDark);

  const padding = size === "sm" ? 12 : size === "lg" ? 20 : 14;

  const variantStyles = {
    elevated: {
      backgroundColor: c.card,
      borderColor: c.border,
      borderWidth: 1,
      overflow: "visible" as const,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: isDark ? 0.25 : 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    outline: {
      backgroundColor: c.cardSubtle,
      borderColor: c.border,
      borderWidth: 1,
    },
    filled: {
      backgroundColor: c.card,
      borderColor: c.border,
      borderWidth: 1,
    },
    ghost: {
      backgroundColor: "transparent",
      borderWidth: 0,
    },
  }[variant];

  return (
    <View
      style={[styles.base, { padding }, variantStyles, style]}
      {...(props as any)}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 8,
    overflow: "hidden",
  },
});
