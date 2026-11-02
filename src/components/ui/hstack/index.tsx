import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';

export interface HStackProps extends ViewProps {
  space?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  reversed?: boolean;
}

const spaceMap: Record<NonNullable<HStackProps['space']>, number> = {
  '2xs': 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
};

export function HStack({ space = 'md', reversed = false, style, children, ...props }: HStackProps) {
  return (
    <View
      style={[
        styles.base,
        {
          flexDirection: reversed ? 'row-reverse' : 'row',
          gap: spaceMap[space] ?? 12,
        },
        style,
      ]}
      {...(props as any)}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    display: 'flex',
    alignItems: 'center',
  },
});
