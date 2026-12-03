import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Button, ButtonText } from '../button';
import { Divider } from '../divider';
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
}: FormScreenLayoutProps) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex1}>
      <ScrollView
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
                  <Button
                    size="md"
                    variant="outline"
                    action="default"
                    style={styles.flex1}
                    isDisabled={isSubmitting}
                    onPress={onCancel}>
                    <ButtonText>{cancelLabel}</ButtonText>
                  </Button>
                )}
                {onSubmit && (
                  <Button
                    size="md"
                    action="primary"
                    style={styles.flex1}
                    isLoading={isSubmitting}
                    isDisabled={isSubmitDisabled}
                    onPress={onSubmit}>
                    <ButtonText>{submitLabel}</ButtonText>
                  </Button>
                )}
              </HStack>
            )
          )}

          {onDelete && (
            <View style={styles.deleteSection}>
              <Divider style={styles.deleteDivider} />
              <Button
                size="md"
                variant="outline"
                action="negative"
                isDisabled={isSubmitting}
                onPress={onDelete}>
                <ButtonText>{deleteLabel}</ButtonText>
              </Button>
            </View>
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
  deleteSection: {
    marginTop: 8,
    gap: 12,
  },
  deleteDivider: {
    marginVertical: 2,
  },
});
