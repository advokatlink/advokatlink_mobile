import React from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  count?: number;
  style?: ViewStyle;
}

export function Chip({
  label,
  selected = false,
  onPress,
  leftIcon,
  rightIcon,
  count,
  style,
}: ChipProps) {
  const { colors } = useBaseTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected
            ? colors.ink
            : pressed
            ? colors.bgTertiary
            : colors.bgSecondary,
          borderColor: selected ? colors.ink : colors.border,
        },
        style,
      ]}>
      {leftIcon}
      <Text
        size="xs"
        weight={selected ? 'semibold' : 'medium'}
        style={{
          color: selected ? colors.textInverse : colors.textSecondary,
        }}>
        {label}
        {count !== undefined ? ` (${count})` : ''}
      </Text>
      {rightIcon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
});
