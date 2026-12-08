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

export type ButtonVariant = "solid" | "outline" | "link" | "subtle";
export type ButtonAction =
  | "primary"
  | "secondary"
  | "positive"
  | "negative"
  | "default";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
export type CircleButtonSize = "sm" | "md" | "lg";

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
  label?: string;
  style?: ViewStyle | ((state: { pressed: boolean }) => ViewStyle);
  children?: React.ReactNode;
}

export type StandardButtonProps = Omit<ButtonProps, "variant" | "action">;

export type SubtleButtonIcon =
  | React.ComponentType<{ size?: number; color?: string }>
  | React.ReactElement<{ size?: number; color?: string }>
  | React.ReactNode;

export interface SubtleButtonProps extends StandardButtonProps {
  icon?: SubtleButtonIcon;
}

export interface CircleButtonProps extends Omit<PressableProps, "style"> {
  size?: CircleButtonSize;
  isDisabled?: boolean;
  isLoading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle | ((state: { pressed: boolean }) => ViewStyle);
  children?: React.ReactNode;
}

const IOS_BUTTON_RADIUS = 16;

const BUTTON_FONT_SIZES: Record<ButtonSize, number> = {
  xs: 12,
  sm: 13,
  md: 15,
  lg: 15,
  xl: 16,
};

function getActionPalette(isDark: boolean, action: ButtonAction) {
  const c = getBaseColors(isDark);

  // Dark theme: white fill + dark text; Light theme: dark fill + white text
  const primaryPalette = {
    base: isDark ? "#FFFFFF" : "#191919",
    pressed: isDark ? "#E5E5E5" : "#333333",
    border: isDark ? "#FFFFFF" : "#191919",
    text: isDark ? "#191919" : "#FFFFFF",
    outlineText: isDark ? "#FFFFFF" : "#191919",
    pressedTint: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(25, 25, 25, 0.08)",
  };

  const secondaryPalette = {
    base: isDark ? "#2F2F2F" : "#191919",
    pressed: isDark ? "#3D3D3D" : "#333333",
    border: isDark ? "#FFFFFF" : "#191919",
    text: "#FFFFFF",
    outlineText: isDark ? "#FFFFFF" : "#191919",
    pressedTint: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(25, 25, 25, 0.08)",
  };

  const negativePalette = {
    base: c.tags.error.text,
    pressed: isDark ? "#E05A50" : "#B83B37",
    border: c.tags.error.border,
    text: "#FFFFFF",
    outlineText: c.tags.error.text,
    pressedTint: c.tags.error.bg,
  };

  return {
    primary: primaryPalette,
    secondary: secondaryPalette,
    positive: primaryPalette,
    negative: negativePalette,
    default: secondaryPalette,
  }[action];
}

export function Button({
  variant = "solid",
  action = "primary",
  size = "md",
  isDisabled = false,
  isLoading = false,
  disabled,
  label,
  style,
  children,
  ...props
}: ButtonProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const c = getBaseColors(isDark);
  const actionColors = getActionPalette(isDark, action);
  const effectiveDisabled = Boolean(isDisabled || disabled || isLoading);

  const sizePaddings = {
    xs: { height: 32, paddingHorizontal: 12, borderRadius: IOS_BUTTON_RADIUS },
    sm: { height: 38, paddingHorizontal: 14, borderRadius: IOS_BUTTON_RADIUS },
    md: { height: 46, paddingHorizontal: 18, borderRadius: IOS_BUTTON_RADIUS },
    lg: { height: 50, paddingHorizontal: 20, borderRadius: IOS_BUTTON_RADIUS },
    xl: { height: 54, paddingHorizontal: 24, borderRadius: IOS_BUTTON_RADIUS },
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
          } else if (variant === "outline") {
            bg = pressed ? actionColors.pressedTint : "transparent";
            borderColor = actionColors.border;
            borderWidth = 1.5;
          } else if (variant === "link") {
            bg = pressed ? actionColors.pressedTint : "transparent";
          } else if (variant === "subtle") {
            bg = pressed ? c.bgTertiary : c.bgSecondary;
          }

          const baseStyle: ViewStyle = {
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            borderCurve: "continuous",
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
        ) : label ? (
          <ButtonText>{label}</ButtonText>
        ) : (
          children
        )}
      </Pressable>
    </ButtonContext.Provider>
  );
}

/**
 * Standard Primary Button (iOS roundedRectangle radius: 16).
 * Dark theme: white button, dark text. Light theme: dark button, white text.
 */
export function PrimaryButton(props: StandardButtonProps) {
  return <Button variant="solid" action="primary" {...props} />;
}

/**
 * Standard Secondary Button (iOS roundedRectangle radius: 16).
 * Dark theme: white border, white text. Light theme: dark border, dark text.
 */
export function SecondaryButton(props: StandardButtonProps) {
  return <Button variant="outline" action="secondary" {...props} />;
}

function isIconComponent(
  icon: SubtleButtonIcon,
): icon is React.ComponentType<{ size?: number; color?: string }> {
  if (typeof icon === "function") {
    return true;
  }
  if (
    typeof icon === "object" &&
    icon !== null &&
    !React.isValidElement(icon) &&
    "$$typeof" in icon
  ) {
    return true;
  }
  return false;
}

function renderSubtleIcon(
  icon: SubtleButtonIcon | undefined,
  size: number,
  color: string,
): React.ReactNode {
  if (icon === null || icon === undefined || typeof icon === "boolean") {
    return null;
  }
  if (React.isValidElement(icon)) {
    const element = icon as React.ReactElement<{ size?: number; color?: string }>;
    return React.cloneElement(element, {
      size: element.props.size ?? size,
      color: element.props.color ?? color,
    });
  }
  if (isIconComponent(icon)) {
    const IconComponent = icon;
    return <IconComponent size={size} color={color} />;
  }
  return icon;
}

/**
 * Standard Subtle Button (iOS roundedRectangle radius: 16).
 * Dark theme: slightly lighter than general background.
 * Light theme: slightly darker than general background.
 * Accepts an optional icon placed before the text, matching the text size and color.
 */
export function SubtleButton({
  size = "md",
  icon,
  label,
  children,
  ...props
}: SubtleButtonProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const palette = getActionPalette(isDark, "secondary");
  const iconSize = BUTTON_FONT_SIZES[size];
  const iconColor = palette.outlineText;

  const renderedIcon = renderSubtleIcon(icon, iconSize, iconColor);
  const content = label ? (
    <ButtonText>{label}</ButtonText>
  ) : typeof children === "string" || typeof children === "number" ? (
    <ButtonText>{children}</ButtonText>
  ) : (
    children
  );

  return (
    <Button variant="subtle" action="secondary" size={size} {...props}>
      {renderedIcon}
      {content}
    </Button>
  );
}

const CIRCLE_SIZES: Record<CircleButtonSize, number> = {
  sm: 32,
  md: 36,
  lg: 44,
};

/**
 * Standard Primary Circle Button.
 * Dark theme: white circle, dark icon/content. Light theme: dark circle, white icon/content.
 */
export function PrimaryCircleButton({
  size = "md",
  isDisabled = false,
  isLoading = false,
  disabled,
  icon,
  style,
  children,
  ...props
}: CircleButtonProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const palette = getActionPalette(isDark, "primary");
  const effectiveDisabled = Boolean(isDisabled || disabled || isLoading);
  const dimension = CIRCLE_SIZES[size];

  return (
    <ButtonContext.Provider
      value={{
        variant: "solid",
        action: "primary",
        size: "md",
        isDisabled: effectiveDisabled,
        isLoading,
      }}
    >
      <Pressable
        disabled={effectiveDisabled}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={({ pressed }) => {
          const baseStyle: ViewStyle = {
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? palette.pressed : palette.base,
            opacity: isLoading ? 0.72 : effectiveDisabled ? 0.45 : 1,
          };
          const userStyle =
            typeof style === "function" ? style({ pressed }) : style;
          return [baseStyle, userStyle];
        }}
        {...(props as any)}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={palette.text} />
        ) : (
          icon ?? children
        )}
      </Pressable>
    </ButtonContext.Provider>
  );
}

/**
 * Standard Secondary Circle Button.
 * Dark theme: white border, white icon/content. Light theme: dark border, dark icon/content.
 */
export function SecondaryCircleButton({
  size = "md",
  isDisabled = false,
  isLoading = false,
  disabled,
  icon,
  style,
  children,
  ...props
}: CircleButtonProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const palette = getActionPalette(isDark, "secondary");
  const effectiveDisabled = Boolean(isDisabled || disabled || isLoading);
  const dimension = CIRCLE_SIZES[size];

  return (
    <ButtonContext.Provider
      value={{
        variant: "outline",
        action: "secondary",
        size: "md",
        isDisabled: effectiveDisabled,
        isLoading,
      }}
    >
      <Pressable
        disabled={effectiveDisabled}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={({ pressed }) => {
          const baseStyle: ViewStyle = {
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? palette.pressedTint : "transparent",
            borderColor: palette.border,
            borderWidth: 1.5,
            opacity: isLoading ? 0.72 : effectiveDisabled ? 0.45 : 1,
          };
          const userStyle =
            typeof style === "function" ? style({ pressed }) : style;
          return [baseStyle, userStyle];
        }}
        {...(props as any)}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={palette.outlineText} />
        ) : (
          icon ?? children
        )}
      </Pressable>
    </ButtonContext.Provider>
  );
}

/**
 * Subtle Circle Button.
 * Dark theme: slightly lighter than general background.
 * Light theme: slightly darker than general background.
 */
export function SubtleCircleButton({
  size = "md",
  isDisabled = false,
  isLoading = false,
  disabled,
  icon,
  style,
  children,
  ...props
}: CircleButtonProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const c = getBaseColors(isDark);
  const effectiveDisabled = Boolean(isDisabled || disabled || isLoading);
  const dimension = CIRCLE_SIZES[size];

  return (
    <ButtonContext.Provider
      value={{
        variant: "link",
        action: "secondary",
        size: "md",
        isDisabled: effectiveDisabled,
        isLoading,
      }}
    >
      <Pressable
        disabled={effectiveDisabled}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={({ pressed }) => {
          const baseStyle: ViewStyle = {
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? c.bgTertiary : c.bgSecondary,
            opacity: isLoading ? 0.72 : effectiveDisabled ? 0.45 : 1,
          };
          const userStyle =
            typeof style === "function" ? style({ pressed }) : style;
          return [baseStyle, userStyle];
        }}
        {...(props as any)}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={c.text} />
        ) : (
          icon ?? children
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

  const fontSize = BUTTON_FONT_SIZES[size];

  const color = variant === "solid" ? actionColors.text : actionColors.outlineText;

  return (
    <RNText
      style={[
        styles.text,
        {
          color,
          fontSize,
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
