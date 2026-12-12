import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonText, PrimaryButton, SecondaryButton } from '../button';
import { HStack } from '../hstack';
import { Text } from '../text';
import { VStack } from '../vstack';

export interface FormScreenLayoutProps {
  subtitle?: string;
  children: React.ReactNode;
  submitLabel?: string;
  cancelLabel?: string;
  onSubmit?: () => void;
  onCancel?: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  isSubmitting?: boolean;
  isSubmitDisabled?: boolean;
  footer?: React.ReactNode;
  contentStyle?: ViewStyle;
  keyboardVerticalOffset?: number;
}

/**
 * Unified borderless form layout for creating/adding/editing items across all screens.
 * Renders fields directly on the screen canvas without a Card wrapper.
 */
export function FormScreenLayout({
  subtitle,
  children,
  submitLabel = 'Зберегти',
  cancelLabel = 'Скасувати',
  onSubmit,
  onCancel,
  onDelete,
  deleteLabel = 'Видалити',
  isSubmitting = false,
  isSubmitDisabled = false,
  footer,
  contentStyle,
  keyboardVerticalOffset,
}: FormScreenLayoutProps) {
  const insets = useSafeAreaInsets();
  // Offset equals AppHeader height (~54) + top safe area inset
  const resolvedKeyboardOffset =
    keyboardVerticalOffset ?? Math.max(insets.top, 8) + 54;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      keyboardVerticalOffset={resolvedKeyboardOffset}
      style={styles.flex1}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.flex1}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.container, contentStyle]}>
        <VStack space="md">
          {Boolean(subtitle) && (
            <Text size="xs" subtle>
              {subtitle}
            </Text>
          )}

          {children}

          {footer ?? (
            (onCancel || onSubmit) && (
              <HStack space="sm" style={styles.actionsRow}>
                {onCancel && (
                  <SecondaryButton
                    size="md"
                    style={styles.flex1}
                    isDisabled={isSubmitting}
                    onPress={onCancel}>
                    <ButtonText>{cancelLabel}</ButtonText>
                  </SecondaryButton>
                )}
                {onSubmit && (
                  <PrimaryButton
                    size="md"
                    style={styles.flex1}
                    isLoading={isSubmitting}
                    isDisabled={isSubmitDisabled}
                    onPress={onSubmit}>
                    <ButtonText>{submitLabel}</ButtonText>
                  </PrimaryButton>
                )}
              </HStack>
            )
          )}

          {onDelete && (
            <SecondaryButton
              size="md"
              style={styles.deleteBtn}
              isDisabled={isSubmitting}
              onPress={onDelete}>
              <ButtonText style={styles.deleteBtnTxt}>{deleteLabel}</ButtonText>
            </SecondaryButton>
          )}
        </VStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  actionsRow: {
    marginTop: 12,
    width: '100%',
  },
  deleteBtn: {
    marginTop: 16,
    borderWidth: 0,
    backgroundColor: '#D44C471c',
  },
  deleteBtnTxt: {
    color: '#D44C47',
  },
});
