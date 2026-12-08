import React from 'react';
import { Pressable, PressableProps, StyleSheet, ViewStyle } from 'react-native';
import { useBaseTheme } from '../use-base-theme';

export type IconButtonVariant = 'subtle' | 'solid' | 'accent' | 'ghost' | 'danger';
export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps extends Omit<PressableProps, 'style'> {
  icon: React.ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  style?: ViewStyle;
}

export function IconButton({
  icon,
  variant = 'subtle',
  size = 'md',
  disabled,
  style,
  ...props
}: IconButtonProps) {
  const { colors } = useBaseTheme();

  const dimensions = {
    sm: { width: 32, height: 32, borderRadius: 16 },
    md: { width: 36, height: 36, borderRadius: 18 },
    lg: { width: 44, height: 44, borderRadius: 22 },
  }[size];

  const palette = {
    subtle: {
      bg: colors.bgSecondary,
      pressedBg: colors.bgTertiary,
      border: colors.border,
      borderWidth: 1,
    },
    solid: {
      bg: colors.ink,
      pressedBg: colors.inkPressed,
      border: 'transparent',
      borderWidth: 0,
    },
    accent: {
      bg: colors.ink,
      pressedBg: colors.inkPressed,
      border: 'transparent',
      borderWidth: 0,
    },
    ghost: {
      bg: 'transparent',
      pressedBg: colors.bgHover,
      border: 'transparent',
      borderWidth: 0,
    },
    danger: {
      bg: colors.tags.error.bg,
      pressedBg: colors.tags.error.border,
      border: colors.tags.error.border,
      borderWidth: 1,
    },
  }[variant];

  return (
    <Pressable
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={({ pressed }) => [
        styles.base,
        dimensions,
        {
          backgroundColor: pressed ? palette.pressedBg : palette.bg,
          borderColor: palette.border,
          borderWidth: palette.borderWidth,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
      {...props}>
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
