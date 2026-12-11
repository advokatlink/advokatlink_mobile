import { getBaseColors } from "@/constants/theme";
import { StyleSheet, View, ViewProps } from "react-native";
import { useGluestack } from "../gluestack-ui-provider";

export interface CardProps extends ViewProps {
  size?: "sm" | "md" | "lg";
  variant?: "elevated" | "outline" | "ghost" | "filled";
}

export function Card({ size = "md", variant = "filled", style, children, ...props }: CardProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const c = getBaseColors(isDark);

  const padding = size === "sm" ? 12 : size === "lg" ? 20 : 14;

  const iosShadow = {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: isDark ? 0.28 : 0.06,
    shadowRadius: 0,
    elevation: 0,
  };

  const variantStyles = {
    elevated: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      ...iosShadow,
    },
    outline: {
      backgroundColor: c.card,
      borderColor: c.border,
      // borderWidth: 1,
    },
    filled: {
      backgroundColor: c.card,
    },
    ghost: {
      backgroundColor: "transparent",
      borderWidth: 0,
    },
  }[variant];

  return (
    <View style={[styles.base, { padding }, variantStyles, style]} {...(props as any)}>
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
