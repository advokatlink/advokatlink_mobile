import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { Text } from "../text";

export interface SectionHeaderProps {
  title: string;
  rightElement?: React.ReactNode;
  style?: ViewStyle;
}

export function SectionHeader({
  title,
  rightElement,
  style,
}: SectionHeaderProps) {
  return (
    <View style={[styles.container, style]}>
      <Text size="xs" weight="semibold" subtle style={styles.title}>
        {title}
      </Text>
      {rightElement}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 0,
  },
  title: {
    textTransform: "uppercase",
    letterSpacing: 0.5,
    fontSize: 11,
  },
});
