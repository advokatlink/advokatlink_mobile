import {
  Card,
  EmptyState,
  Heading,
  HStack,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChatIcon, UserIcon } from "@/components/ui/icons";
import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

export interface DialogContactItem {
  id: string;
  name: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

interface DialogsListScreenProps {
  contacts: DialogContactItem[];
  onSelectContact: (clientId: string) => void;
}

export function DialogsListScreen({
  contacts,
  onSelectContact,
}: DialogsListScreenProps) {
  const { colors } = useBaseTheme();

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {contacts.length === 0 ? (
        <EmptyState
          icon={<ChatIcon size={26} color={colors.textTertiary} />}
          title="Діалогів поки немає"
          description="Коли клієнт приєднається до кабінету, тут з'явиться чат."
        />
      ) : (
        <VStack space="sm">
          {contacts.map((contact) => (
            <TouchableOpacity
              key={contact.id}
              onPress={() => onSelectContact(contact.id)}
              activeOpacity={0.7}
            >
              <Card variant="filled" style={styles.clientCard}>
                <HStack style={styles.justifyBetween}>
                  <HStack space="md">
                    <View
                      style={[
                        styles.avatar,
                        {
                          backgroundColor: colors.bgSecondary,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <UserIcon size={18} color={colors.text} />
                    </View>
                    <VStack space="2xs">
                      <Heading size="sm" weight="semibold">
                        {contact.name}
                      </Heading>
                      <Text
                        size="xs"
                        subtle
                        numberOfLines={1}
                        style={styles.lastMsgText}
                      >
                        {contact.lastMessage || "Немає повідомлень"}
                      </Text>
                    </VStack>
                  </HStack>

                  <VStack space="xs" style={styles.alignEnd}>
                    <Text size="2xs" subtle>
                      {contact.lastMessageTime}
                    </Text>
                    {Boolean(contact.unreadCount > 0) && (
                      <View
                        style={[
                          styles.unreadBadgeCircle,
                          { backgroundColor: colors.tags.error.text },
                        ]}
                      >
                        <Text style={styles.unreadBadgeText}>
                          {contact.unreadCount}
                        </Text>
                      </View>
                    )}
                  </VStack>
                </HStack>
              </Card>
            </TouchableOpacity>
          ))}
        </VStack>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  clientCard: {
    padding: 14,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: "continuous",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  lastMsgText: {
    maxWidth: 200,
    marginTop: 2,
  },
  alignEnd: {
    alignItems: "flex-end",
  },
  unreadBadgeCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  unreadBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 14,
  },
});
