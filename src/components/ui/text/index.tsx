import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { useGluestack } from '../gluestack-ui-provider';

export interface TextProps extends RNTextProps {
  size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  subtle?: boolean;
}

const sizeStyles = StyleSheet.create({
  '2xs': { fontSize: 10, lineHeight: 14 },
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 14, lineHeight: 20 },
  md: { fontSize: 16, lineHeight: 22 },
  lg: { fontSize: 18, lineHeight: 24 },
  xl: { fontSize: 20, lineHeight: 26 },
  '2xl': { fontSize: 24, lineHeight: 30 },
});

const weightStyles = StyleSheet.create({
  normal: { fontWeight: '400' },
  medium: { fontWeight: '500' },
  semibold: { fontWeight: '600' },
  bold: { fontWeight: '700' },
});

export function Text({
  size = 'md',
  weight = 'normal',
  subtle = false,
  style,
  children,
  ...props
}: TextProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === 'dark';

  const defaultColor = subtle
    ? isDark
      ? '#94A3B8'
      : '#64748B'
    : isDark
    ? '#E2E8F0'
    : '#1E293B';

  return (
    <RNText
      style={[
        { color: defaultColor },
        sizeStyles[size],
        weightStyles[weight],
        style,
      ]}
      {...(props as any)}>
      {children}
    </RNText>
  );
}
