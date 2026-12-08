import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryCircleButton } from '../button';
import { Heading } from '../heading';
import { CheckIcon, UserIcon } from '../icons';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface ClientPickerItem {
  id: string;
  name: string;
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

function getInitials(name: string): string {
  const cleaned = name.replace(/[«»"'()]/g, ' ').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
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
  const { isDark, colors } = useBaseTheme();
  const insets = useSafeAreaInsets();
  const [draftIds, setDraftIds] = useState<string[]>(selectedIds);
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setDraftIds(selectedIds);
    }
  }

  const toggleClient = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    onConfirm(draftIds);
    onClose();
  };

  const avatarBg = isDark ? '#3A3A3C' : '#9B9A97';
  const confirmIconColor = isDark ? '#191919' : '#FFFFFF';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}>
          <View style={styles.handleWrapper}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: colors.border },
            ]}>
            <View style={styles.headerSideSpacer} />
            <Heading
              size="md"
              weight="semibold"
              numberOfLines={1}
              style={styles.headerTitle}>
              {title}
            </Heading>
            <View style={styles.headerSideRight}>
              <PrimaryCircleButton
                size="md"
                onPress={handleConfirm}
                icon={<CheckIcon size={18} color={confirmIconColor} />}
              />
            </View>
          </View>

          {clients.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text size="sm" subtle style={styles.emptyText}>
                {emptyText}
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled">
              {clients.map((client, idx) => {
                const isSelected = draftIds.includes(client.id);
                const initials = getInitials(client.name);
                return (
                  <Pressable
                    key={client.id}
                    onPress={() => toggleClient(client.id)}
                    style={({ pressed }) => [
                      styles.row,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                      {
                        backgroundColor: pressed
                          ? colors.bgHover
                          : 'transparent',
                      },
                    ]}>
                    <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
                      {initials ? (
                        <Text
                          size="sm"
                          weight="semibold"
                          style={styles.avatarText}>
                          {initials}
                        </Text>
                      ) : (
                        <UserIcon size={18} color="#FFFFFF" />
                      )}
                    </View>

                    <Text
                      size="md"
                      weight={isSelected ? 'semibold' : 'medium'}
                      numberOfLines={1}
                      style={styles.clientName}>
                      {client.name}
                    </Text>

                    <View style={styles.checkSlot}>
                      {isSelected && (
                        <CheckIcon size={20} color={colors.text} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    height: '80%',
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSideSpacer: {
    width: 36,
  },
  headerSideRight: {
    width: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  clientName: {
    flex: 1,
  },
  checkSlot: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyText: {
    textAlign: 'center',
  },
});
