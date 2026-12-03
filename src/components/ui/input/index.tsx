import React from 'react';
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface InputProps extends TextInputProps {
  label?: string;
  helperText?: string;
  error?: string | null;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export function Input({
  label,
  helperText,
  error,
  leftIcon,
  rightElement,
  containerStyle,
  style,
  multiline,
  ...props
}: InputProps) {
  const { colors } = useBaseTheme();

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {Boolean(label) && (
        <Text size="xs" weight="medium" subtle style={styles.label}>
          {label}
        </Text>
      )}
      <View
        style={[
          styles.fieldContainer,
          multiline && styles.multilineContainer,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.tags.error.text : colors.borderStrong,
          },
        ]}>
        {leftIcon ? <View style={styles.leftSlot}>{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={colors.textTertiary}
          multiline={multiline}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            { color: colors.text },
            style,
          ]}
          {...props}
        />
        {rightElement ? <View style={styles.rightSlot}>{rightElement}</View> : null}
      </View>
      {error ? (
        <Text size="xs" style={[styles.helper, { color: colors.tags.error.text }]}>
          {error}
        </Text>
      ) : helperText ? (
        <Text size="xs" subtle style={styles.helper}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: 5,
  },
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 11,
    minHeight: 42,
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: 9,
    minHeight: 84,
  },
  leftSlot: {
    marginRight: 8,
  },
  rightSlot: {
    marginLeft: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  multilineInput: {
    textAlignVertical: 'top',
    paddingVertical: 0,
  },
  helper: {
    marginTop: 4,
  },
});
