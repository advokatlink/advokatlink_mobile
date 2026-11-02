import {
  Text as RNText,
  TextProps as RNTextProps,
  StyleSheet,
} from "react-native";
import { useGluestack } from "../gluestack-ui-provider";

export interface HeadingProps extends RNTextProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
  weight?: "normal" | "medium" | "semibold" | "bold" | "extrabold";
}

const sizeStyles = StyleSheet.create({
  xs: { fontSize: 14, lineHeight: 18 },
  sm: { fontSize: 16, lineHeight: 22 },
  md: { fontSize: 18, lineHeight: 24 },
  lg: { fontSize: 20, lineHeight: 26 },
  xl: { fontSize: 24, lineHeight: 30 },
  "2xl": { fontSize: 28, lineHeight: 34 },
  "3xl": { fontSize: 32, lineHeight: 38 },
  "4xl": { fontSize: 36, lineHeight: 42 },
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
  const defaultColor = colorMode === "dark" ? "#F8FAFC" : "#0F172A";

  return (
    <RNText
      style={[
        { color: defaultColor },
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
