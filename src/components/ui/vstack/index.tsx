import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';

export interface VStackProps extends ViewProps {
  space?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  reversed?: boolean;
}

const spaceMap: Record<NonNullable<VStackProps['space']>, number> = {
  '2xs': 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
};

export function VStack({ space = 'md', reversed = false, style, children, ...props }: VStackProps) {
  return (
    <View
      style={[
        styles.base,
        {
          flexDirection: reversed ? 'column-reverse' : 'column',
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
  },
});
