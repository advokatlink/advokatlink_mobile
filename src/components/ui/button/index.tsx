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
  style?: ViewStyle | ((state: { pressed: boolean }) => ViewStyle);
  children?: React.ReactNode;
}

export function Button({
  variant = "solid",
  action = "primary",
  size = "md",
  isDisabled = false,
  style,
  children,
  ...props
}: ButtonProps) {
  const actionColors = {
    primary: {
      base: "#1D4ED8",
      pressed: "#1E40AF",
      border: "#1D4ED8",
      text: "#FFFFFF",
    },
    secondary: {
      base: "#0F766E",
      pressed: "#115E59",
      border: "#0F766E",
      text: "#FFFFFF",
    },
    positive: {
      base: "#16A34A",
      pressed: "#15803D",
      border: "#16A34A",
      text: "#FFFFFF",
    },
    negative: {
      base: "#DC2626",
      pressed: "#B91C1C",
      border: "#DC2626",
      text: "#FFFFFF",
    },
    default: {
      base: "#647ea3",
      pressed: "#1E293B",
      border: "#5c7394",
      text: "#FFFFFF",
    },
  }[action];

  const sizePaddings = {
    xs: { height: 32, paddingHorizontal: 12, borderRadius: 8 },
    sm: { height: 38, paddingHorizontal: 16, borderRadius: 10 },
    md: { height: 46, paddingHorizontal: 20, borderRadius: 12 },
    lg: { height: 52, paddingHorizontal: 24, borderRadius: 14 },
    xl: { height: 58, paddingHorizontal: 28, borderRadius: 16 },
  }[size];

  return (
    <ButtonContext.Provider value={{ variant, action, size, isDisabled }}>
      <Pressable
        disabled={isDisabled}
        style={({ pressed }) => {
          let bg = "transparent";
          let borderColor = "transparent";
          let borderWidth = 0;

          if (variant === "solid") {
            bg = pressed ? actionColors.pressed : actionColors.base;
          } else if (variant === "outline") {
            bg = pressed ? `${actionColors.base}15` : "transparent";
            borderColor = actionColors.border;
            borderWidth = 1.5;
          } else if (variant === "link") {
            bg = pressed ? `${actionColors.base}10` : "transparent";
          }

          const baseStyle: ViewStyle = {
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            opacity: isDisabled ? 0.45 : 1,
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
        {children}
      </Pressable>
    </ButtonContext.Provider>
  );
}

export interface ButtonTextProps extends RNTextProps {
  children?: React.ReactNode;
}

export function ButtonText({ style, children, ...props }: ButtonTextProps) {
  const { variant, action, size } = useContext(ButtonContext);

  const textColors = {
    primary: "#1D4ED8",
    secondary: "#0F766E",
    positive: "#16A34A",
    negative: "#DC2626",
    default: "#5c7597",
  }[action];

  const fontSizes = {
    xs: 12,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 18,
  }[size];

  const color = variant === "solid" ? "#FFFFFF" : textColors;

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
  const { variant } = useContext(ButtonContext);
  const defaultColor = variant === "solid" ? "#FFFFFF" : "#1D4ED8";
  return <ActivityIndicator size="small" color={color ?? defaultColor} />;
}

export interface ButtonIconProps {
  as: React.ElementType;
  size?: number;
  color?: string;
}

export function ButtonIcon({
  as: IconComponent,
  size = 18,
  color,
}: ButtonIconProps) {
  const { variant, action } = useContext(ButtonContext);
  const textColors = {
    primary: "#1D4ED8",
    secondary: "#0F766E",
    positive: "#16A34A",
    negative: "#DC2626",
    default: "#334155",
  }[action];

  const resolvedColor = color ?? (variant === "solid" ? "#FFFFFF" : textColors);

  return <IconComponent size={size} color={resolvedColor} />;
}

const styles = StyleSheet.create({
  text: {
    fontWeight: "600",
    textAlign: "center",
    letterSpacing: 0.2,
  },
});
