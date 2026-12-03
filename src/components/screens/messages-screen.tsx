import {
  Button,
  ButtonText,
  Card,
  Heading,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import { UserIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface MessagesScreenProps {
  onBackToClients?: () => void;
  activeClientId?: string | null;
  onSelectClient?: (clientId: string | null) => void;
}

export function MessagesScreen({
  activeClientId,
  onSelectClient,
}: MessagesScreenProps = {}) {
  const { clients, sendMessage, markDialogRead } = useAppData();
  const { role, user, lawyerProfile } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // For both lawyer & client: selected contact/client ID. If null, show contacts list.
  const [internalClientId, setInternalClientId] = useState<string | null>(null);

  const selectedClientId =
    activeClientId !== undefined ? activeClientId : internalClientId;

  const setSelectedClientId = (id: string | null) => {
    if (onSelectClient) {
      onSelectClient(id);
    } else {
      setInternalClientId(id);
    }
  };

  useEffect(() => {
    if (selectedClientId) {
      markDialogRead(selectedClientId);
    }
  }, [selectedClientId]); // eslint-disable-line react-hooks/exhaustive-deps

  const [inputText, setInputText] = useState("");

  const activeClient = clients.find((c) => c.id === selectedClientId);

  const handleSend = () => {
    if (!inputText.trim() || !activeClient) return;
    sendMessage(
      activeClient.id,
      inputText.trim(),
      role === "lawyer" ? "lawyer" : "client",
    );
    setInputText("");
  };

  const inputBg = isDark ? "#1E293B" : "#F1F5F9";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";

  // CONTACTS LIST VIEW (Both Lawyer and Client see contacts list when no contact is selected)
  if (!selectedClientId) {
    const myClientId = user?.id ?? clients[0]?.id ?? "client-kovalenko";
    const myDialog = clients.find((c) => c.id === myClientId);
    // For client, show lawyer contact card as first chat partner
    const contactsList =
      role === "client"
        ? [
            {
              id: myClientId,
              name: lawyerProfile.name || "Адвокат",
              activeCaseNumber: myDialog?.activeCaseNumber ?? "",
              lastMessage: myDialog?.lastMessage || "Натисніть, щоб відкрити чат",
              lastMessageTime: myDialog?.lastMessageTime ?? "",
              unreadCount: myDialog?.unreadCount ?? 0,
            },
          ]
        : clients;

    return (
      <ScrollView contentContainerStyle={styles.container}>
        <VStack space="md">
          {contactsList.map((contact) => (
            <TouchableOpacity
              key={contact.id}
              onPress={() => setSelectedClientId(contact.id)}
              activeOpacity={0.7}
            >
              <Card variant="elevated" style={styles.clientCard}>
                <HStack style={styles.justifyBetween}>
                  <HStack space="md">
                    <View style={styles.avatar}>
                      <UserIcon size={20} color="#2563EB" />
                    </View>
                    <VStack space="xs">
                      <Heading size="sm" weight="semibold">
                        {contact.name}
                      </Heading>
                      <Text
                        size="xs"
                        numberOfLines={1}
                        style={styles.lastMsgText}
                      >
                        {contact.lastMessage}
                      </Text>
                    </VStack>
                  </HStack>

                  <VStack space="xs" style={styles.alignEnd}>
                    <Text size="2xs" subtle>
                      {contact.lastMessageTime}
                    </Text>
                    {Boolean(contact.unreadCount > 0) && (
                      <View style={styles.unreadBadgeCircle}>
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
      </ScrollView>
    );
  }

  // CHAT VIEW (Without top subheader bar, with avatars opposite messages)
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.chatContainer}
    >
      {/* Messages list */}
      <ScrollView
        contentContainerStyle={styles.messagesList}
        ref={(ref) => ref?.scrollToEnd({ animated: true })}
      >
        {activeClient?.messages.map((msg) => {
          const isMe =
            (role === "lawyer" && msg.senderRole === "lawyer") ||
            (role === "client" && msg.senderRole === "client");

          const bubbleBg = isMe
            ? isDark
              ? "#1D4ED8"
              : "#2563EB"
            : isDark
              ? "#334155"
              : "#E2E8F0";

          const textColor = isMe ? "#FFFFFF" : isDark ? "#F8FAFC" : "#0F172A";
          const avatarBg = isMe
            ? isDark
              ? "#1E3A8A"
              : "#DBEAFE"
            : isDark
              ? "#1E293B"
              : "#E2E8F0";
          const avatarIconColor = isMe
            ? "#2563EB"
            : isDark
              ? "#CBD5E1"
              : "#475569";

          return (
            <View
              key={msg.id}
              style={[
                styles.bubbleWrapper,
                isMe ? styles.alignRight : styles.alignLeft,
              ]}
            >
              {!isMe && (
                <View style={[styles.msgAvatar, { backgroundColor: avatarBg }]}>
                  <UserIcon size={16} color={avatarIconColor} />
                </View>
              )}

              <View
                style={[styles.messageBubble, { backgroundColor: bubbleBg }]}
              >
                <Text
                  size="2xs"
                  weight="semibold"
                  style={{ color: isMe ? "#BFDBFE" : "#64748B" }}
                >
                  {msg.senderName}
                </Text>
                <Text size="sm" style={{ color: textColor, marginTop: 2 }}>
                  {msg.text}
                </Text>
                <Text
                  size="2xs"
                  style={[
                    styles.timeLabel,
                    { color: isMe ? "#DBEAFE" : "#94A3B8" },
                  ]}
                >
                  {msg.timestamp}
                </Text>
              </View>

              {isMe && (
                <View style={[styles.msgAvatar, { backgroundColor: avatarBg }]}>
                  <UserIcon size={16} color={avatarIconColor} />
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Message input bar */}
      <View
        style={[
          styles.inputContainer,
          {
            borderTopColor: inputBorder,
            backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
          },
        ]}
      >
        <TextInput
          placeholder="Напишіть повідомлення..."
          placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
          value={inputText}
          onChangeText={setInputText}
          style={[
            styles.textInput,
            {
              backgroundColor: inputBg,
              borderColor: inputBorder,
              color: inputColor,
            },
          ]}
        />
        <Button size="sm" action="primary" onPress={handleSend}>
          <ButtonText>Надіслати</ButtonText>
        </Button>
      </View>
    </KeyboardAvoidingView>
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
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#3B82F620",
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
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
    gap: 12,
  },
  bubbleWrapper: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  alignRight: {
    justifyContent: "flex-end",
  },
  alignLeft: {
    justifyContent: "flex-start",
  },
  msgAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  messageBubble: {
    maxWidth: "75%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  timeLabel: {
    alignSelf: "flex-end",
    marginTop: 4,
  },
  unreadBadgeCircle: {
    backgroundColor: "#EF4444",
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
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  textInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    borderWidth: 1,
    fontSize: 14,
  },
});
