import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';
import { useGluestack } from '../gluestack-ui-provider';

export interface CardProps extends ViewProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'elevated' | 'outline' | 'ghost' | 'filled';
}

export function Card({
  size = 'md',
  variant = 'filled',
  style,
  children,
  ...props
}: CardProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === 'dark';

  const padding = size === 'sm' ? 12 : size === 'lg' ? 24 : 16;

  const variantStyles = {
    elevated: {
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderColor: isDark ? '#334155' : '#E2E8F0',
      borderWidth: 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.3 : 0.08,
      shadowRadius: 12,
      elevation: 3,
    },
    outline: {
      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
      borderWidth: 0,
    },
    filled: {
      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
      borderWidth: 0,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderWidth: 0,
    },
  }[variant];

  return (
    <View
      style={[
        styles.base,
        { padding },
        variantStyles,
        style,
      ]}
      {...(props as any)}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 16,
    overflow: 'hidden',
  },
});
