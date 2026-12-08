import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  style,
}: EmptyStateProps) {
  const { colors } = useBaseTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bgSecondary,
          borderColor: colors.border,
        },
        style,
      ]}>
      {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
      <Text size="sm" weight="semibold" style={styles.textCenter}>
        {title}
      </Text>
      {Boolean(description) && (
        <Text size="xs" subtle style={styles.textCenter}>
          {description}
        </Text>
      )}
      {action ? <View style={styles.actionSlot}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 28,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    gap: 6,
  },
  iconSlot: {
    marginBottom: 4,
  },
  textCenter: {
    textAlign: 'center',
  },
  actionSlot: {
    marginTop: 8,
  },
});
