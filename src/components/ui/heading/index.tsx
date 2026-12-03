import {
  Text as RNText,
  TextProps as RNTextProps,
  StyleSheet,
} from "react-native";
import { getBaseColors } from "@/constants/theme";
import { useGluestack } from "../gluestack-ui-provider";

export interface HeadingProps extends RNTextProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
  weight?: "normal" | "medium" | "semibold" | "bold" | "extrabold";
}

const sizeStyles = StyleSheet.create({
  xs: { fontSize: 14, lineHeight: 19, letterSpacing: -0.1 },
  sm: { fontSize: 16, lineHeight: 22, letterSpacing: -0.15 },
  md: { fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  lg: { fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  xl: { fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
  "2xl": { fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  "3xl": { fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  "4xl": { fontSize: 36, lineHeight: 42, letterSpacing: -0.7 },
});

const weightStyles = StyleSheet.create({
  normal: { fontWeight: "400" },
  medium: { fontWeight: "500" },
  semibold: { fontWeight: "600" },
  bold: { fontWeight: "700" },
  extrabold: { fontWeight: "800" },
});

export function Heading({
  size = "xl",
  weight = "bold",
  style,
  children,
  ...props
}: HeadingProps) {
  const { colorMode } = useGluestack();
  const c = getBaseColors(colorMode === "dark");

  return (
    <RNText
      style={[
        { color: c.text },
        sizeStyles[size],
        weightStyles[weight],
        style,
      ]}
      {...(props as any)}
    >
      {children}
    </RNText>
  );
}
