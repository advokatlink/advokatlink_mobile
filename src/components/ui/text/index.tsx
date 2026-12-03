import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { getBaseColors } from '@/constants/theme';
import { useGluestack } from '../gluestack-ui-provider';

export interface TextProps extends RNTextProps {
  size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  subtle?: boolean;
}

const sizeStyles = StyleSheet.create({
  '2xs': { fontSize: 10, lineHeight: 14 },
  xs: { fontSize: 12, lineHeight: 17 },
  sm: { fontSize: 14, lineHeight: 20 },
  md: { fontSize: 15, lineHeight: 22 },
  lg: { fontSize: 17, lineHeight: 24 },
  xl: { fontSize: 19, lineHeight: 26 },
  '2xl': { fontSize: 23, lineHeight: 30 },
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
  const c = getBaseColors(colorMode === 'dark');

  const defaultColor = subtle ? c.textSecondary : c.text;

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
