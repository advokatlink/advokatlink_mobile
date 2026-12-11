import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, splitFullName } from '../avatar';
import { PickerSheet } from '../picker-sheet';
import { Text } from '../text';

export interface ClientPickerItem {
  id: string;
  name: string;
  avatarColorIndex?: number;
}

export interface ClientPickerSheetProps {
  visible: boolean;
  clients: ClientPickerItem[];
  selectedIds: string[];
  onClose: () => void;
  onConfirm: (selectedIds: string[]) => void;
  title?: string;
  emptyText?: string;
}

export function ClientPickerSheet({
  visible,
  clients,
  selectedIds,
  onClose,
  onConfirm,
  title = 'Вибір клієнта',
  emptyText = 'Немає клієнтів. Спочатку додайте клієнта у розділі «Клієнти».',
}: ClientPickerSheetProps) {
  return (
    <PickerSheet
      visible={visible}
      items={clients}
      keyExtractor={(client) => client.id}
      selectedIds={selectedIds}
      multiple
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      emptyText={emptyText}
      renderItem={(client, isSelected) => {
        const { firstName, lastName } = splitFullName(client.name);
        return (
          <View style={styles.clientRow}>
            <Avatar
              firstName={firstName}
              lastName={lastName}
              size={40}
              colorIndex={client.avatarColorIndex}
            />
            <Text
              size="md"
              weight={isSelected ? 'semibold' : 'medium'}
              numberOfLines={1}
              style={styles.clientName}>
              {client.name}
            </Text>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clientName: {
    flex: 1,
  },
});
