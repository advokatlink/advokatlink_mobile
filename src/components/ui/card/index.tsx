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

  const iosShadow = {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.28 : 0.06,
    shadowRadius: 8,
    elevation: 2,
  };

  const variantStyles = {
    elevated: {
      backgroundColor: c.card,
      ...iosShadow,
    },
    outline: {
      backgroundColor: c.card,
      borderColor: c.border,
      borderWidth: 1,
      ...iosShadow,
    },
    filled: {
      backgroundColor: c.card,
      ...iosShadow,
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
    borderRadius: 16,
    borderCurve: "continuous",
  },
});
