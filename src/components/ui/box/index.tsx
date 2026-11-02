import React from 'react';
import { View, ViewProps } from 'react-native';

export interface BoxProps extends ViewProps {
  children?: React.ReactNode;
}

export function Box({ style, children, ...props }: BoxProps) {
  return (
    <View style={style} {...(props as any)}>
      {children}
    </View>
  );
}
