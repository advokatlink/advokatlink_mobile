import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from '../icons';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface SelectOption {
  value: string;
  label: string;
  subtitle?: string;
}

export interface SelectDropdownProps {
  label?: string;
  placeholder?: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  emptyText?: string;
  containerStyle?: ViewStyle;
}

export function SelectDropdown({
  label,
  placeholder = 'Оберіть значення',
  options,
  value,
  onChange,
  emptyText = 'Список порожній',
  containerStyle,
}: SelectDropdownProps) {
  const { colors } = useBaseTheme();
  const [isOpen, setIsOpen] = useState(false);

  const selectedOption = options.find((o) => o.value === value);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {Boolean(label) && (
        <Text size="xs" weight="bold" style={[styles.label, { color: colors.text }]}>
          {label}
        </Text>
      )}

      <Pressable
        onPress={() => setIsOpen((prev) => !prev)}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed ? colors.bgTertiary : colors.inputBg,
          },
        ]}>
        <Text
          size="md"
          numberOfLines={1}
          style={{
            flex: 1,
            color: selectedOption ? colors.text : colors.textTertiary,
          }}>
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        {isOpen ? (
          <ChevronUpIcon size={18} color={colors.textSecondary} />
        ) : (
          <ChevronDownIcon size={18} color={colors.textSecondary} />
        )}
      </Pressable>

      {isOpen && (
        <View
          style={[
            styles.menu,
            {
              backgroundColor: colors.card,
              borderColor: colors.borderStrong,
            },
          ]}>
          {options.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text size="xs" subtle>
                {emptyText}
              </Text>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              style={styles.menuScroll}>
              {options.map((opt, idx) => {
                const isSelected = opt.value === value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      idx > 0 && {
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                      },
                      {
                        backgroundColor: isSelected
                          ? colors.bgSecondary
                          : pressed
                          ? colors.bgHover
                          : 'transparent',
                      },
                    ]}>
                    <View style={styles.optionTextCol}>
                      <Text
                        size="sm"
                        weight={isSelected ? 'semibold' : 'normal'}
                        numberOfLines={1}>
                        {opt.label}
                      </Text>
                      {Boolean(opt.subtitle) && (
                        <Text size="2xs" subtle numberOfLines={1}>
                          {opt.subtitle}
                        </Text>
                      )}
                    </View>
                    {isSelected && <CheckIcon size={16} color={colors.text} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}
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
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderWidth: 0,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    minHeight: 46,
  },
  menu: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  menuScroll: {
    maxHeight: 220,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  optionTextCol: {
    flex: 1,
    gap: 2,
  },
  emptyBox: {
    padding: 12,
    alignItems: 'center',
  },
});
