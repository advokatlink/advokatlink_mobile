import React from 'react';
import { View, Text as RNText, ViewProps, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { useGluestack } from '../gluestack-ui-provider';

export interface BadgeProps extends ViewProps {
  action?: 'info' | 'success' | 'warning' | 'error' | 'muted';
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
        info: { bg: 'rgba(30, 58, 138, 0.45)', text: '#93C5FD', border: '#1D4ED8' },
        success: { bg: 'rgba(20, 83, 45, 0.45)', text: '#86EFAC', border: '#16A34A' },
        warning: { bg: 'rgba(113, 63, 18, 0.45)', text: '#FDE047', border: '#CA8A04' },
        error: { bg: 'rgba(127, 29, 29, 0.45)', text: '#FCA5A5', border: '#DC2626' },
        muted: { bg: 'rgba(51, 65, 85, 0.45)', text: '#CBD5E1', border: '#475569' },
      }[action]
    : {
        info: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
        success: { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
        warning: { bg: '#FEFCE8', text: '#A16207', border: '#FEF08A' },
        error: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
        muted: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' },
      }[action];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: variant === 'solid' ? colorMap.bg : 'transparent',
          borderColor: colorMap.border,
          borderWidth: 1,
        },
        style,
      ]}
      {...(props as any)}>
      {children}
    </View>
  );
}

export interface BadgeTextProps extends RNTextProps {
  action?: 'info' | 'success' | 'warning' | 'error' | 'muted';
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
        warning: '#FDE047',
        error: '#FCA5A5',
        muted: '#CBD5E1',
      }[action]
    : {
        info: '#1D4ED8',
        success: '#15803D',
        warning: '#A16207',
        error: '#B91C1C',
        muted: '#475569',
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
