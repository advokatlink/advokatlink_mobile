import {
  Avatar,
  Card,
  EmptyState,
  Heading,
  HStack,
  SearchInputBar,
  splitFullName,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChatIcon } from "@/components/ui/icons";
import React, { useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

export interface DialogContactItem {
  id: string;
  name: string;
  subtitle?: string;
  avatarColorIndex?: number;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

interface DialogsListScreenProps {
  contacts: DialogContactItem[];
  onSelectContact: (clientId: string) => void;
  onRefresh?: () => Promise<void>;
  role?: "lawyer" | "client" | null;
}

export function DialogsListScreen({
  contacts,
  onSelectContact,
  onRefresh,
  role,
}: DialogsListScreenProps) {
  const { colors } = useBaseTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const showSearch = contacts.length > 1;

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.subtitle?.toLowerCase().includes(q) ?? false) ||
        c.lastMessage.toLowerCase().includes(q)
    );
  }, [contacts, searchQuery]);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.textSecondary}
          />
        ) : undefined
      }
    >
      {showSearch && (
        <SearchInputBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Пошук контакту..."
          style={styles.searchBar}
        />
      )}

      {contacts.length === 0 ? (
        <EmptyState
          icon={<ChatIcon size={26} color={colors.textTertiary} />}
          title="Контактів для чату поки немає"
          description={
            role === "client"
              ? "Щойно вас підключать до адвоката, тут з'явиться чат."
              : "Коли клієнт приєднається до кабінету, тут з'явиться чат."
          }
        />
      ) : filteredContacts.length === 0 ? (
        <EmptyState
          icon={<ChatIcon size={26} color={colors.textTertiary} />}
          title="Нічого не знайдено"
          description="Спробуйте змінити пошуковий запит."
        />
      ) : (
        <VStack space="sm">
          {filteredContacts.map((contact) => {
            const { firstName, lastName } = splitFullName(contact.name);
            const hasUnread = contact.unreadCount > 0;
            const badgeLabel =
              contact.unreadCount > 99 ? "99+" : String(contact.unreadCount);

            return (
              <TouchableOpacity
                key={contact.id}
                onPress={() => onSelectContact(contact.id)}
                activeOpacity={0.7}
              >
                <Card variant="filled" style={styles.clientCard}>
                  <HStack space="md" style={styles.row}>
                    <Avatar
                      firstName={firstName}
                      lastName={lastName}
                      size={44}
                      colorIndex={contact.avatarColorIndex}
                    />
                    <VStack space="2xs" style={styles.contentCol}>
                      <HStack style={styles.topLine}>
                        <Heading
                          size="sm"
                          weight="semibold"
                          numberOfLines={1}
                          style={styles.nameText}
                        >
                          {contact.name}
                        </Heading>
                        {contact.lastMessageTime ? (
                          <Text
                            size="2xs"
                            subtle={!hasUnread}
                            weight={hasUnread ? "semibold" : "normal"}
                            style={
                              hasUnread
                                ? { color: colors.tags.error.text }
                                : undefined
                            }
                          >
                            {contact.lastMessageTime}
                          </Text>
                        ) : null}
                      </HStack>

                      <HStack style={styles.bottomLine}>
                        <Text
                          size="xs"
                          subtle={!hasUnread}
                          weight={hasUnread ? "medium" : "normal"}
                          numberOfLines={1}
                          style={styles.lastMsgText}
                        >
                          {contact.lastMessage ||
                            contact.subtitle ||
                            "Натисніть, щоб почати чат"}
                        </Text>
                        {hasUnread && (
                          <View
                            style={[
                              styles.unreadBadgeCircle,
                              { backgroundColor: colors.tags.error.text },
                            ]}
                          >
                            <Text style={styles.unreadBadgeText}>
                              {badgeLabel}
                            </Text>
                          </View>
                        )}
                      </HStack>
                    </VStack>
                  </HStack>
                </Card>
              </TouchableOpacity>
            );
          })}
        </VStack>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  searchBar: {
    marginBottom: 12,
  },
  clientCard: {
    padding: 14,
  },
  row: {
    alignItems: "center",
    width: "100%",
  },
  contentCol: {
    flex: 1,
    minWidth: 0,
  },
  topLine: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  nameText: {
    flex: 1,
  },
  bottomLine: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 2,
  },
  lastMsgText: {
    flex: 1,
  },
  unreadBadgeCircle: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 14,
  },
});
