import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { ButtonText, PrimaryButton, SecondaryButton } from '../button';
import { CalendarIcon, ClockIcon, XIcon } from '../icons';
import { Input } from '../input';
import { ModalSheet } from '../modal-sheet';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export type DateFormat = 'iso' | 'dmy';

export interface DatePickerFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  format?: DateFormat;
  allowClear?: boolean;
  containerStyle?: ViewStyle;
}

export interface TimePickerFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  containerStyle?: ViewStyle;
}

function parseDateValue(value: string): Date {
  const trimmed = value.trim();
  if (!trimmed) return new Date();

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const parsed = new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  const dmyMatch = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const parsed = new Date(
      Number(dmyMatch[3]),
      Number(dmyMatch[2]) - 1,
      Number(dmyMatch[1])
    );
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return new Date();
}

function formatDateValue(date: Date, format: DateFormat): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return format === 'dmy' ? `${d}.${m}.${y}` : `${y}-${m}-${d}`;
}

function formatDisplayDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    return `${d}.${m}.${y}`;
  }

  const dmyMatch = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return `${d}.${m}.${y}`;
  }

  return trimmed;
}

function parseTimeValue(value: string): Date {
  const base = new Date();
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (match) {
    base.setHours(Number(match[1]), Number(match[2]), 0, 0);
  } else {
    base.setHours(10, 0, 0, 0);
  }
  return base;
}

function formatTimeValue(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function DatePickerField({
  label,
  value,
  onChange,
  placeholder = 'Оберіть дату',
  format = 'iso',
  allowClear = false,
  containerStyle,
}: DatePickerFieldProps) {
  const { isDark, colors } = useBaseTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [draftDate, setDraftDate] = useState<Date>(() => parseDateValue(value));

  if (Platform.OS === 'web') {
    return (
      <Input
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        rightElement={<CalendarIcon size={16} color={colors.textSecondary} />}
        containerStyle={containerStyle}
      />
    );
  }

  const handleOpen = () => {
    setDraftDate(parseDateValue(value));
    setIsOpen(true);
  };

  const handleAndroidChange = (event: DateTimePickerEvent, selected?: Date) => {
    setIsOpen(false);
    if (event.type === 'set' && selected) {
      onChange(formatDateValue(selected, format));
    }
  };

  const handleIosChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (selected) {
      setDraftDate(selected);
    }
  };

  const handleIosConfirm = () => {
    onChange(formatDateValue(draftDate, format));
    setIsOpen(false);
  };

  const displayValue = formatDisplayDate(value);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {Boolean(label) && (
        <Text size="xs" weight="bold" style={[styles.label, { color: colors.text }]}>
          {label}
        </Text>
      )}

      <Pressable
        onPress={handleOpen}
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
            color: displayValue ? colors.text : colors.textTertiary,
          }}>
          {displayValue || placeholder}
        </Text>
        {allowClear && Boolean(value) ? (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onChange('');
            }}>
            <XIcon size={15} color={colors.textSecondary} />
          </Pressable>
        ) : null}
        <CalendarIcon size={16} color={colors.textSecondary} />
      </Pressable>

      {Platform.OS === 'android' && isOpen && (
        <DateTimePicker
          value={draftDate}
          mode="date"
          display="default"
          onChange={handleAndroidChange}
        />
      )}

      {Platform.OS === 'ios' && (
        <ModalSheet
          visible={isOpen}
          onClose={() => setIsOpen(false)}
          title={label || 'Оберіть дату'}
          footer={
            <>
              <SecondaryButton
                size="sm"
                onPress={() => setIsOpen(false)}>
                <ButtonText>Скасувати</ButtonText>
              </SecondaryButton>
              <PrimaryButton size="sm" onPress={handleIosConfirm}>
                <ButtonText>Обрати</ButtonText>
              </PrimaryButton>
            </>
          }>
          <View style={styles.iosPickerBox}>
            <DateTimePicker
              value={draftDate}
              mode="date"
              display="inline"
              themeVariant={isDark ? 'dark' : 'light'}
              locale="uk-UA"
              onChange={handleIosChange}
            />
          </View>
        </ModalSheet>
      )}
    </View>
  );
}

export function TimePickerField({
  label,
  value,
  onChange,
  placeholder = 'Оберіть час',
  allowClear = false,
  containerStyle,
}: TimePickerFieldProps) {
  const { isDark, colors } = useBaseTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [draftTime, setDraftTime] = useState<Date>(() => parseTimeValue(value));

  if (Platform.OS === 'web') {
    return (
      <Input
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        rightElement={<ClockIcon size={16} color={colors.textSecondary} />}
        containerStyle={containerStyle}
      />
    );
  }

  const handleOpen = () => {
    setDraftTime(parseTimeValue(value));
    setIsOpen(true);
  };

  const handleAndroidChange = (event: DateTimePickerEvent, selected?: Date) => {
    setIsOpen(false);
    if (event.type === 'set' && selected) {
      onChange(formatTimeValue(selected));
    }
  };

  const handleIosChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (selected) {
      setDraftTime(selected);
    }
  };

  const handleIosConfirm = () => {
    onChange(formatTimeValue(draftTime));
    setIsOpen(false);
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {Boolean(label) && (
        <Text size="xs" weight="bold" style={[styles.label, { color: colors.text }]}>
          {label}
        </Text>
      )}

      <Pressable
        onPress={handleOpen}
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
            color: value ? colors.text : colors.textTertiary,
          }}>
          {value || placeholder}
        </Text>
        {allowClear && Boolean(value) ? (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onChange('');
            }}>
            <XIcon size={15} color={colors.textSecondary} />
          </Pressable>
        ) : null}
        <ClockIcon size={16} color={colors.textSecondary} />
      </Pressable>

      {Platform.OS === 'android' && isOpen && (
        <DateTimePicker
          value={draftTime}
          mode="time"
          is24Hour
          display="default"
          onChange={handleAndroidChange}
        />
      )}

      {Platform.OS === 'ios' && (
        <ModalSheet
          visible={isOpen}
          onClose={() => setIsOpen(false)}
          title={label || 'Оберіть час'}
          footer={
            <>
              <SecondaryButton
                size="sm"
                onPress={() => setIsOpen(false)}>
                <ButtonText>Скасувати</ButtonText>
              </SecondaryButton>
              <PrimaryButton size="sm" onPress={handleIosConfirm}>
                <ButtonText>Обрати</ButtonText>
              </PrimaryButton>
            </>
          }>
          <View style={styles.iosPickerBox}>
            <DateTimePicker
              value={draftTime}
              mode="time"
              display="spinner"
              themeVariant={isDark ? 'dark' : 'light'}
              locale="uk-UA"
              onChange={handleIosChange}
            />
          </View>
        </ModalSheet>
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
  iosPickerBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
