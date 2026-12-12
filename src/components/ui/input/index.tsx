import React, { useRef } from 'react';
import {
  Pressable,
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
  inputRef?: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
}

export function Input({
  label,
  helperText,
  error,
  leftIcon,
  rightElement,
  containerStyle,
  inputRef: externalInputRef,
  style,
  multiline,
  editable,
  ...props
}: InputProps) {
  const { colors } = useBaseTheme();
  const internalInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const inputRef = externalInputRef ?? internalInputRef;

  const isReadOnly = editable === false;

  const handleContainerPress = () => {
    if (isReadOnly) return;
    inputRef.current?.focus();
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {Boolean(label) && (
        <Text size="xs" weight="bold" style={[styles.label, { color: colors.text }]}>
          {label}
        </Text>
      )}
      <Pressable
        onPress={handleContainerPress}
        disabled={isReadOnly}
        style={[
          styles.fieldContainer,
          multiline && styles.multilineContainer,
          isReadOnly && styles.readOnlyContainer,
          {
            backgroundColor: colors.inputBg,
          },
        ]}>
        {leftIcon ? <View style={styles.leftSlot}>{leftIcon}</View> : null}
        <TextInput
          ref={inputRef}
          editable={editable}
          placeholderTextColor={colors.textTertiary}
          multiline={multiline}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            { color: isReadOnly ? colors.textSecondary : colors.text },
            style,
          ]}
          {...props}
        />
        {rightElement ? <View style={styles.rightSlot}>{rightElement}</View> : null}
      </Pressable>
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
    marginBottom: 6,
  },
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    minHeight: 46,
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: 12,
    minHeight: 92,
  },
  readOnlyContainer: {
    opacity: 0.65,
  },
  leftSlot: {
    marginRight: 8,
  },
  rightSlot: {
    marginLeft: 8,
  },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    fontSize: 15,
    paddingVertical: 10,
  },
  multilineInput: {
    textAlignVertical: 'top',
    paddingVertical: 0,
    minHeight: 68,
  },
  helper: {
    marginTop: 5,
  },
});
