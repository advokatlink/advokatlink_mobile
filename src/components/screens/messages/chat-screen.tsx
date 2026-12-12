import {
  Avatar,
  Input,
  PrimaryCircleButton,
  splitFullName,
  Text,
  useBaseTheme,
} from "@/components/ui";
import { EditIcon, SendIcon, XIcon } from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { ChatMessage, ClientContact } from "@/data/mock-data";
import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const EDIT_WINDOW_MS = 10 * 60 * 1000;

const UK_MONTHS_GENITIVE = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMessageDate(msg: ChatMessage): Date {
  if (msg.createdAtIso) {
    const parsed = new Date(msg.createdAtIso);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  const now = new Date();
  const date = new Date(now);
  if (msg.timestamp.toLowerCase().startsWith("вчора")) {
    date.setDate(now.getDate() - 1);
  }
  const timeMatch = /(\d{1,2}):(\d{2})/.exec(msg.timestamp);
  if (timeMatch) {
    date.setHours(Number(timeMatch[1]), Number(timeMatch[2]), 0, 0);
  }
  return date;
}

function canEditMessage(msg: ChatMessage, nowMs: number = Date.now()): boolean {
  const createdAt = getMessageDate(msg);
  return nowMs - createdAt.getTime() <= EDIT_WINDOW_MS;
}

function formatChatDateLabel(date: Date): string {
  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);
  const targetKey = toLocalDateKey(date);

  if (targetKey === todayKey) return "Сьогодні";
  if (targetKey === yesterdayKey) return "Вчора";

  const day = date.getDate();
  const month = UK_MONTHS_GENITIVE[date.getMonth()] ?? "";
  if (date.getFullYear() === now.getFullYear()) {
    return `${day} ${month}`;
  }
  return `${day} ${month} ${date.getFullYear()} р.`;
}

interface ChatScreenProps {
  client?: ClientContact;
  role: "lawyer" | "client" | null;
  onSendMessage: (text: string) => void;
  onEditMessage?: (
    messageId: string,
    text: string
  ) => Promise<{ error?: string }>;
}

export function ChatScreen({
  client,
  role,
  onSendMessage,
  onEditMessage,
}: ChatScreenProps) {
  const { user, lawyerProfile } = useRole();
  const { isDark, colors } = useBaseTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const sendIconColor = isDark ? "#191919" : "#FFFFFF";
  const messages = client?.messages ?? [];

  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [inputText, setInputText] = useState("");
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(
    null
  );
  const [isSavingEdit, setIsSavingEdit] = useState(false);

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

  const handleStartEdit = (msg: ChatMessage) => {
    if (!canEditMessage(msg)) {
      toast.info(
        "Редагування недоступне",
        "Повідомлення можна редагувати лише протягом 10 хвилин після відправки"
      );
      return;
    }
    setEditingMessage(msg);
    setInputText(msg.text);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setInputText("");
    Keyboard.dismiss();
  };

  const handleSend = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || !client || isSavingEdit) return;

    if (editingMessage) {
      if (!canEditMessage(editingMessage)) {
        toast.info(
          "Редагування недоступне",
          "Минуло більше 10 хвилин з моменту відправки повідомлення"
        );
        setEditingMessage(null);
        setInputText("");
        Keyboard.dismiss();
        return;
      }

      if (trimmed === editingMessage.text.trim()) {
        setEditingMessage(null);
        setInputText("");
        Keyboard.dismiss();
        return;
      }

      setIsSavingEdit(true);
      try {
        const res = await onEditMessage?.(editingMessage.id, trimmed);
        if (res?.error) {
          toast.error("Помилка", res.error);
          return;
        }
        setEditingMessage(null);
        setInputText("");
        Keyboard.dismiss();
      } finally {
        setIsSavingEdit(false);
      }
      return;
    }

    onSendMessage(trimmed);
    setInputText("");
    Keyboard.dismiss();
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
        showsVerticalScrollIndicator={false}
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: false })
        }
      >
        {messages.length === 0 ? (
          <View style={styles.emptyMessages}>
            <Text size="sm" subtle style={styles.emptyMessagesText}>
              Повідомлень поки немає. Напишіть перше повідомлення нижче.
            </Text>
          </View>
        ) : (
          messages.map((msg, index) => {
          const msgDate = getMessageDate(msg);
          const dateKey = toLocalDateKey(msgDate);
          const prevDateKey =
            index > 0 ? toLocalDateKey(getMessageDate(messages[index - 1])) : null;
          const showDateSeparator = dateKey !== prevDateKey;

          const isMe =
            (role === "lawyer" && msg.senderRole === "lawyer") ||
            (role === "client" && msg.senderRole === "client");

          const bubbleBg = isMe
            ? isDark
              ? colors.bgHover
              : colors.ink
            : isDark
            ? colors.card
            : colors.bgSecondary;
          const bubbleBorder = isMe
            ? isDark
              ? colors.borderStrong
              : colors.ink
            : colors.border;
          const textColor = isMe && !isDark ? colors.textInverse : colors.text;
          const metaColor =
            isMe && !isDark ? colors.textInverse : colors.textSecondary;
          const { firstName, lastName } = splitFullName(msg.senderName);
          const avatarColorIndex =
            msg.senderAvatarColorIndex ??
            (msg.senderRole === "lawyer"
              ? lawyerProfile.avatarColorIndex
              : isMe
              ? user?.avatarColorIndex
              : client?.avatarColorIndex);

          return (
            <React.Fragment key={msg.id}>
              {showDateSeparator && (
                <View style={styles.dateSeparator}>
                  <View
                    style={[
                      styles.dateSeparatorLine,
                      { backgroundColor: colors.border },
                    ]}
                  />
                  <Text size="2xs" subtle weight="medium">
                    {formatChatDateLabel(msgDate)}
                  </Text>
                  <View
                    style={[
                      styles.dateSeparatorLine,
                      { backgroundColor: colors.border },
                    ]}
                  />
                </View>
              )}

              <View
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

                <Pressable
                  disabled={!isMe}
                  delayLongPress={300}
                  onLongPress={() => handleStartEdit(msg)}
                  style={({ pressed }) => [
                    styles.messageBubble,
                    isMe && styles.myMessageBubble,
                    { backgroundColor: bubbleBg, borderColor: bubbleBorder },
                    editingMessage?.id === msg.id && styles.editingBubble,
                    isMe && pressed && styles.bubblePressed,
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
                    {msg.editedAt ? `відредаговано ${msg.editedAt}` : msg.timestamp}
                  </Text>
                </Pressable>

                {isMe && (
                  <Avatar
                    firstName={firstName}
                    lastName={lastName}
                    size={30}
                    colorIndex={avatarColorIndex}
                  />
                )}
              </View>
            </React.Fragment>
          );
        })
        )}
      </ScrollView>

      <View
        style={[
          styles.composerWrapper,
          {
            borderTopColor: colors.border,
            backgroundColor: colors.bg,
            paddingBottom: isKeyboardOpen ? 10 : Math.max(insets.bottom, 10),
          },
        ]}
      >
        {editingMessage && (
          <View
            style={[
              styles.editingBanner,
              {
                borderBottomColor: colors.border,
                backgroundColor: colors.bgSecondary,
              },
            ]}
          >
            <EditIcon size={14} color={colors.textSecondary} />
            <View style={styles.flex1}>
              <Text size="2xs" weight="semibold">
                Редагування повідомлення
              </Text>
              <Text size="xs" subtle numberOfLines={1}>
                {editingMessage.text}
              </Text>
            </View>
            <Pressable
              onPress={handleCancelEdit}
              hitSlop={8}
              accessibilityLabel="Скасувати редагування"
            >
              <XIcon size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
        )}

        <View style={styles.inputContainer}>
          <View style={styles.flex1}>
            <Input
              inputRef={inputRef}
              placeholder={
                editingMessage
                  ? "Редагуйте повідомлення..."
                  : "Напишіть повідомлення..."
              }
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => void handleSend()}
              returnKeyType="send"
            />
          </View>
          <PrimaryCircleButton
            size="lg"
            onPress={() => void handleSend()}
            isLoading={isSavingEdit}
            isDisabled={!inputText.trim() || !client}
            accessibilityLabel={
              editingMessage
                ? "Зберегти відредаговане повідомлення"
                : "Надіслати повідомлення"
            }
            icon={<SendIcon size={18} color={sendIconColor} />}
          />
        </View>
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
    flexGrow: 1,
    padding: 16,
    gap: 10,
  },
  emptyMessages: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyMessagesText: {
    textAlign: "center",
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
  myMessageBubble: {
    borderBottomRightRadius: 2,
  },
  editingBubble: {
    opacity: 0.72,
  },
  bubblePressed: {
    opacity: 0.85,
  },
  dateSeparator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 6,
  },
  dateSeparatorLine: {
    flex: 1,
    height: 1,
  },
  timeLabel: {
    alignSelf: "flex-end",
    marginTop: 4,
  },
  composerWrapper: {
    borderTopWidth: 1,
  },
  editingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
});
