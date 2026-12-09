import React from 'react';
import { View, Text as RNText, ViewProps, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { getBaseColors } from '@/constants/theme';
import { useGluestack } from '../gluestack-ui-provider';

export interface BadgeProps extends ViewProps {
  action?: 'info' | 'success' | 'warning' | 'error' | 'muted' | 'purple' | 'yellow';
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
  const c = getBaseColors(colorMode === 'dark');
  const tag = c.tags[action];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: variant === 'solid' ? tag.bg : 'transparent',
          borderColor: variant === 'outline' ? tag.border : 'transparent',
          borderWidth: variant === 'outline' ? 1 : 0,
        },
        style,
      ]}
      {...(props as any)}>
      {children}
    </View>
  );
}

export interface BadgeTextProps extends RNTextProps {
  action?: 'info' | 'success' | 'warning' | 'error' | 'muted' | 'purple' | 'yellow';
}

export function BadgeText({
  action = 'info',
  style,
  children,
  ...props
}: BadgeTextProps) {
  const { colorMode } = useGluestack();
  const c = getBaseColors(colorMode === 'dark');
  const tag = c.tags[action];

  return (
    <RNText style={[styles.badgeText, { color: tag.text }, style]} {...(props as any)}>
      {children}
    </RNText>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
});
