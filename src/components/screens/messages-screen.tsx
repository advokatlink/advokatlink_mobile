import {
  ButtonText,
  Card,
  EmptyState,
  Heading,
  HStack,
  Input,
  PrimaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChatIcon, UserIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  const { colors } = useBaseTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [internalClientId, setInternalClientId] = useState<string | null>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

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

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardOpen(true);
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 60);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardOpen(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
  };

  if (!selectedClientId) {
    const myClientId = user?.id ?? clients[0]?.id ?? "client-kovalenko";
    const myDialog = clients.find((c) => c.id === myClientId);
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
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
      >
        {contactsList.length === 0 ? (
          <EmptyState
            icon={<ChatIcon size={26} color={colors.textTertiary} />}
            title="Діалогів поки немає"
            description="Коли клієнт приєднається до кабінету, тут з'явиться чат."
          />
        ) : (
          <VStack space="sm">
            {contactsList.map((contact) => (
              <TouchableOpacity
                key={contact.id}
                onPress={() => setSelectedClientId(contact.id)}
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

  // Offset equals AppHeader height (~52) + top safe area inset
  const headerOffset = Math.max(insets.top, 8) + 54;

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerOffset}
      style={styles.chatContainer}
    >
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: false })
        }
      >
        {activeClient?.messages.map((msg) => {
          const isMe =
            (role === "lawyer" && msg.senderRole === "lawyer") ||
            (role === "client" && msg.senderRole === "client");

          const bubbleBg = isMe ? colors.ink : colors.bgSecondary;
          const bubbleBorder = isMe ? colors.ink : colors.border;
          const textColor = isMe ? colors.textInverse : colors.text;
          const metaColor = isMe ? colors.textInverse : colors.textSecondary;
          const avatarBg = colors.bgSecondary;
          const avatarIconColor = colors.textSecondary;

          return (
            <View
              key={msg.id}
              style={[
                styles.bubbleWrapper,
                isMe ? styles.alignRight : styles.alignLeft,
              ]}
            >
              {!isMe && (
                <View
                  style={[
                    styles.msgAvatar,
                    { backgroundColor: avatarBg, borderColor: colors.border },
                  ]}
                >
                  <UserIcon size={15} color={avatarIconColor} />
                </View>
              )}

              <View
                style={[
                  styles.messageBubble,
                  { backgroundColor: bubbleBg, borderColor: bubbleBorder },
                ]}
              >
                <Text
                  size="2xs"
                  weight="semibold"
                  style={{ color: metaColor, opacity: isMe ? 0.78 : 1 }}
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
                    { color: metaColor, opacity: isMe ? 0.7 : 0.8 },
                  ]}
                >
                  {msg.timestamp}
                </Text>
              </View>

              {isMe && (
                <View
                  style={[
                    styles.msgAvatar,
                    { backgroundColor: avatarBg, borderColor: colors.border },
                  ]}
                >
                  <UserIcon size={15} color={avatarIconColor} />
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.inputContainer,
          {
            borderTopColor: colors.border,
            backgroundColor: colors.bg,
            paddingBottom: isKeyboardOpen ? 10 : Math.max(insets.bottom, 10),
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Input
            placeholder="Напишіть повідомлення..."
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
        </View>
        <PrimaryButton size="md" onPress={handleSend}>
          <ButtonText>Надіслати</ButtonText>
        </PrimaryButton>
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
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
    gap: 10,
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
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  messageBubble: {
    maxWidth: "75%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 1,
  },
  timeLabel: {
    alignSelf: "flex-end",
    marginTop: 4,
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
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
});
