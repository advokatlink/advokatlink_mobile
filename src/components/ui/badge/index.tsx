import React from 'react';
import { View, Text as RNText, ViewProps, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { useGluestack } from '../gluestack-ui-provider';

export interface BadgeProps extends ViewProps {
  action?: 'info' | 'success' | 'warning' | 'error' | 'muted' | 'purple';
  variant?: 'solid' | 'outline';
}

export function Badge({
  action = 'info',
  variant = 'solid',
  style,
  children,
  ...props
}: BadgeProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === 'dark';

  const colorMap = isDark
    ? {
        info: { bg: 'rgba(59, 130, 246, 0.22)', text: '#93C5FD' },
        success: { bg: 'rgba(34, 197, 94, 0.22)', text: '#86EFAC' },
        warning: { bg: 'rgba(249, 115, 22, 0.22)', text: '#FB923C' },
        error: { bg: 'rgba(239, 68, 68, 0.22)', text: '#FCA5A5' },
        muted: { bg: 'rgba(148, 163, 184, 0.2)', text: '#CBD5E1' },
        purple: { bg: 'rgba(168, 85, 247, 0.22)', text: '#D8B4FE' },
      }[action]
    : {
        info: { bg: 'rgba(37, 99, 235, 0.12)', text: '#1D4ED8' },
        success: { bg: 'rgba(22, 163, 74, 0.12)', text: '#15803D' },
        warning: { bg: 'rgba(234, 88, 12, 0.14)', text: '#EA580C' },
        error: { bg: 'rgba(220, 38, 38, 0.12)', text: '#B91C1C' },
        muted: { bg: 'rgba(100, 116, 139, 0.12)', text: '#475569' },
        purple: { bg: 'rgba(147, 51, 234, 0.12)', text: '#7E22CE' },
      }[action];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: variant === 'solid' ? colorMap.bg : 'transparent',
          borderWidth: 0,
        },
        style,
      ]}
      {...(props as any)}>
      {children}
    </View>
  );
}

export interface BadgeTextProps extends RNTextProps {
  action?: 'info' | 'success' | 'warning' | 'error' | 'muted' | 'purple';
}

export function BadgeText({
  action = 'info',
  style,
  children,
  ...props
}: BadgeTextProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === 'dark';

  const colorMap = isDark
    ? {
        info: '#93C5FD',
        success: '#86EFAC',
        warning: '#FB923C',
        error: '#FCA5A5',
        muted: '#CBD5E1',
        purple: '#D8B4FE',
      }[action]
    : {
        info: '#1D4ED8',
        success: '#15803D',
        warning: '#EA580C',
        error: '#B91C1C',
        muted: '#475569',
        purple: '#7E22CE',
      }[action];

  return (
    <RNText style={[styles.badgeText, { color: colorMap }, style]} {...(props as any)}>
      {children}
    </RNText>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
