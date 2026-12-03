import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface DividerProps {
  label?: string;
  style?: ViewStyle;
}

export function Divider({ label, style }: DividerProps) {
  const { colors } = useBaseTheme();

  if (!label) {
    return (
      <View
        style={[
          styles.lineOnly,
          { backgroundColor: colors.border },
          style,
        ]}
      />
    );
  }

  return (
    <View style={[styles.row, style]}>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <View
        style={[
          styles.labelBox,
          {
            backgroundColor: colors.bgSecondary,
            borderColor: colors.border,
          },
        ]}>
        <Text size="xs" weight="medium" subtle>
          {label}
        </Text>
      </View>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  lineOnly: {
    height: 1,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
  },
  line: {
    flex: 1,
    height: 1,
  },
  labelBox: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    marginHorizontal: 8,
  },
});
