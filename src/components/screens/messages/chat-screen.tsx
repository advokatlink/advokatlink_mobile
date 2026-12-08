import {
  Avatar,
  ButtonText,
  Input,
  PrimaryButton,
  splitFullName,
  Text,
  useBaseTheme,
} from "@/components/ui";
import { useRole } from "@/context/role-context";
import { ClientContact } from "@/data/mock-data";
import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ChatScreenProps {
  client?: ClientContact;
  role: "lawyer" | "client" | null;
  onSendMessage: (text: string) => void;
}

export function ChatScreen({ client, role, onSendMessage }: ChatScreenProps) {
  const { user, lawyerProfile } = useRole();
  const { colors } = useBaseTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [inputText, setInputText] = useState("");

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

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

  const handleSend = () => {
    if (!inputText.trim() || !client) return;
    onSendMessage(inputText.trim());
    setInputText("");
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
  };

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
        {client?.messages.map((msg) => {
          const isMe =
            (role === "lawyer" && msg.senderRole === "lawyer") ||
            (role === "client" && msg.senderRole === "client");

          const bubbleBg = isMe ? colors.ink : colors.bgSecondary;
          const bubbleBorder = isMe ? colors.ink : colors.border;
          const textColor = isMe ? colors.textInverse : colors.text;
          const metaColor = isMe ? colors.textInverse : colors.textSecondary;
          const { firstName, lastName } = splitFullName(msg.senderName);
          const avatarColorIndex =
            msg.senderAvatarColorIndex ??
            (msg.senderRole === "lawyer"
              ? lawyerProfile.avatarColorIndex
              : isMe
              ? user?.avatarColorIndex
              : client?.avatarColorIndex);

          return (
            <View
              key={msg.id}
              style={[
                styles.bubbleWrapper,
                isMe ? styles.alignRight : styles.alignLeft,
              ]}
            >
              {!isMe && (
                <Avatar
                  firstName={firstName}
                  lastName={lastName}
                  size={30}
                  colorIndex={avatarColorIndex}
                />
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
                <Avatar
                  firstName={firstName}
                  lastName={lastName}
                  size={30}
                  colorIndex={avatarColorIndex}
                />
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
        <View style={styles.flex1}>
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
  flex1: {
    flex: 1,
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
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
});
