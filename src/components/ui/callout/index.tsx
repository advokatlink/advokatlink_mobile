import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export type CalloutTone = 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'yellow';

export interface CalloutProps {
  tone?: CalloutTone;
  title?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  style?: ViewStyle;
}

export function Callout({
  tone = 'neutral',
  title,
  icon,
  children,
  style,
}: CalloutProps) {
  const { colors } = useBaseTheme();

  const palette =
    tone === 'neutral'
      ? {
          bg: colors.bgSecondary,
          border: colors.border,
          titleColor: colors.text,
          textColor: colors.textSecondary,
        }
      : {
          bg: colors.tags[tone].bg,
          border: colors.tags[tone].border,
          titleColor: colors.tags[tone].text,
          textColor: colors.tags[tone].text,
        };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}>
      {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
      <View style={styles.content}>
        {Boolean(title) && (
          <Text
            size="xs"
            weight="semibold"
            style={[styles.title, { color: palette.titleColor }]}>
            {title}
          </Text>
        )}
        {typeof children === 'string' ? (
          <Text size="xs" style={{ color: palette.textColor }}>
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  iconSlot: {
    marginTop: 1,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  title: {
    marginBottom: 1,
  },
});
