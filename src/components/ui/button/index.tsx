import React, { createContext, useContext } from "react";
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  Text as RNText,
  TextProps as RNTextProps,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { getBaseColors } from "@/constants/theme";
import { useGluestack } from "../gluestack-ui-provider";

export type ButtonVariant = "solid" | "outline" | "link";
export type ButtonAction =
  | "primary"
  | "secondary"
  | "positive"
  | "negative"
  | "default";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

interface ButtonContextType {
  variant: ButtonVariant;
  action: ButtonAction;
  size: ButtonSize;
  isDisabled?: boolean;
  isLoading?: boolean;
}

const ButtonContext = createContext<ButtonContextType>({
  variant: "solid",
  action: "primary",
  size: "md",
});

export interface ButtonProps extends Omit<PressableProps, "style"> {
  variant?: ButtonVariant;
  action?: ButtonAction;
  size?: ButtonSize;
  isDisabled?: boolean;
  isLoading?: boolean;
  style?: ViewStyle | ((state: { pressed: boolean }) => ViewStyle);
  children?: React.ReactNode;
}

function getActionPalette(isDark: boolean, action: ButtonAction) {
  const c = getBaseColors(isDark);

  // Strictly monochrome black & white Base button palette
  const solidInk = {
    base: isDark ? "#F5F5F4" : "#191919",
    pressed: isDark ? "#D6D6D3" : "#37352F",
    border: isDark ? "#F5F5F4" : "#191919",
    text: isDark ? "#191919" : "#FFFFFF",
    outlineText: isDark ? "#F5F5F4" : "#191919",
    pressedTint: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(25, 25, 25, 0.06)",
  };

  const subtleNeutral = {
    base: c.bgSecondary,
    pressed: c.bgTertiary,
    border: c.borderStrong,
    text: c.text,
    outlineText: c.text,
    pressedTint: c.bgHover,
  };

  return {
    primary: solidInk,
    secondary: {
      base: isDark ? "#2F2F2F" : "#37352F",
      pressed: isDark ? "#3D3D3D" : "#191919",
      border: c.borderStrong,
      text: "#FFFFFF",
      outlineText: c.text,
      pressedTint: c.bgHover,
    },
    positive: solidInk,
    negative: {
      base: isDark ? "#2F2F2F" : "#191919",
      pressed: isDark ? "#3D3D3D" : "#37352F",
      border: c.borderStrong,
      text: "#FFFFFF",
      outlineText: c.text,
      pressedTint: c.bgHover,
    },
    default: subtleNeutral,
  }[action];
}

export function Button({
  variant = "solid",
  action = "primary",
  size = "md",
  isDisabled = false,
  isLoading = false,
  disabled,
  style,
  children,
  ...props
}: ButtonProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const actionColors = getActionPalette(isDark, action);
  const effectiveDisabled = Boolean(isDisabled || disabled || isLoading);

  const sizePaddings = {
    xs: { height: 30, paddingHorizontal: 10, borderRadius: 6 },
    sm: { height: 36, paddingHorizontal: 14, borderRadius: 6 },
    md: { height: 42, paddingHorizontal: 16, borderRadius: 6 },
    lg: { height: 48, paddingHorizontal: 20, borderRadius: 8 },
    xl: { height: 52, paddingHorizontal: 24, borderRadius: 8 },
  }[size];

  const spinnerColor =
    variant === "solid" ? actionColors.text : actionColors.outlineText;

  return (
    <ButtonContext.Provider
      value={{
        variant,
        action,
        size,
        isDisabled: effectiveDisabled,
        isLoading,
      }}
    >
      <Pressable
        disabled={effectiveDisabled}
        style={({ pressed }) => {
          let bg = "transparent";
          let borderColor = "transparent";
          let borderWidth = 0;

          if (variant === "solid") {
            bg = pressed ? actionColors.pressed : actionColors.base;
            if (action === "default") {
              borderColor = actionColors.border;
              borderWidth = 1;
            }
          } else if (variant === "outline") {
            bg = pressed ? actionColors.pressedTint : "transparent";
            borderColor = actionColors.border;
            borderWidth = 1;
          } else if (variant === "link") {
            bg = pressed ? actionColors.pressedTint : "transparent";
          }

          const baseStyle: ViewStyle = {
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            opacity: isLoading ? 0.72 : effectiveDisabled ? 0.45 : 1,
            backgroundColor: bg,
            borderColor,
            borderWidth,
            ...sizePaddings,
          };

          const userStyle =
            typeof style === "function" ? style({ pressed }) : style;
          return [baseStyle, userStyle];
        }}
        {...(props as any)}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={spinnerColor} />
        ) : (
          children
        )}
      </Pressable>
    </ButtonContext.Provider>
  );
}

export interface ButtonTextProps extends RNTextProps {
  children?: React.ReactNode;
}

export function ButtonText({ style, children, ...props }: ButtonTextProps) {
  const { variant, action, size } = useContext(ButtonContext);
  const { colorMode } = useGluestack();
  const actionColors = getActionPalette(colorMode === "dark", action);

  const fontSizes = {
    xs: 12,
    sm: 13,
    md: 14,
    lg: 15,
    xl: 16,
  }[size];

  const color = variant === "solid" ? actionColors.text : actionColors.outlineText;

  return (
    <RNText
      style={[
        styles.text,
        {
          color,
          fontSize: fontSizes,
        },
        style,
      ]}
      {...(props as any)}
    >
      {children}
    </RNText>
  );
}

export interface ButtonSpinnerProps {
  color?: string;
}

export function ButtonSpinner({ color }: ButtonSpinnerProps) {
  const { variant, action } = useContext(ButtonContext);
  const { colorMode } = useGluestack();
  const actionColors = getActionPalette(colorMode === "dark", action);
  const defaultColor = variant === "solid" ? actionColors.text : actionColors.outlineText;
  return <ActivityIndicator size="small" color={color ?? defaultColor} />;
}

export interface ButtonIconProps {
  as: React.ElementType;
  size?: number;
  color?: string;
}

export function ButtonIcon({
  as: IconComponent,
  size = 16,
  color,
}: ButtonIconProps) {
  const { variant, action } = useContext(ButtonContext);
  const { colorMode } = useGluestack();
  const actionColors = getActionPalette(colorMode === "dark", action);

  const resolvedColor =
    color ?? (variant === "solid" ? actionColors.text : actionColors.outlineText);

  return <IconComponent size={size} color={resolvedColor} />;
}

const styles = StyleSheet.create({
  text: {
    fontWeight: "600",
    textAlign: "center",
    letterSpacing: 0.1,
  },
});
