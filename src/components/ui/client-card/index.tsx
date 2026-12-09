import { toast } from "@/context/toast-context";
import {
  Linking,
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import { Avatar, splitFullName } from "../avatar";
import { ButtonIcon, SubtleCircleButton } from "../button";
import { Card } from "../card";
import { Divider } from "../divider";
import { HStack } from "../hstack";
import { ChatIcon, MailIcon, PhoneIcon } from "../icons";
import { Text } from "../text";
import { useBaseTheme } from "../use-base-theme";
import { VStack } from "../vstack";

export interface ClientCardProps {
  name: string;
  phone?: string | null;
  email?: string | null;
  avatarColorIndex?: number;
  privateLabel?: string | null;
  subtitle?: string | null;
  onPress?: () => void;
  onChatPress?: () => void;
  showActions?: boolean;
  style?: StyleProp<ViewStyle>;
  cardStyle?: StyleProp<ViewStyle>;
}

export function ClientCard({
  name,
  phone,
  email,
  avatarColorIndex,
  privateLabel,
  subtitle,
  onPress,
  onChatPress,
  showActions = true,
  style,
  cardStyle,
}: ClientCardProps) {
  const { isDark, colors } = useBaseTheme();
  const caption = privateLabel?.trim() || subtitle?.trim() || "";
  const trimmedEmail = email?.trim() ?? "";
  const trimmedPhone = phone?.trim() ?? "";
  const hasEmail = trimmedEmail.length > 0;
  const hasPhone = trimmedPhone.length > 0;

  const circleButtonStyle = ({ pressed }: { pressed: boolean }): ViewStyle => ({
    backgroundColor: isDark
      ? pressed
        ? colors.borderStrong
        : colors.bgTertiary
      : pressed
        ? colors.bgTertiary
        : colors.bgSecondary,
  });

  const cardContent = (
    <Card
      variant="elevated"
      style={[styles.card, cardStyle, !onPress && style]}
    >
      <VStack space="md" style={styles.content}>
        <VStack space="sm" style={styles.headerBlock}>
          <Avatar
            {...splitFullName(name)}
            size={64}
            colorIndex={avatarColorIndex}
          />
          <VStack space="2xs" style={styles.nameBlock}>
            <Text
              size="md"
              weight="semibold"
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.centeredText}
            >
              {name}
            </Text>
            {caption ? (
              <Text
                size="xs"
                subtle
                numberOfLines={1}
                ellipsizeMode="tail"
                style={styles.centeredText}
              >
                {caption}
              </Text>
            ) : null}
          </VStack>
        </VStack>

        {showActions && (
          <VStack space="md" style={styles.footerBlock}>
            <Divider />
            <HStack space="md" style={styles.actionButtonsRow}>
              <SubtleCircleButton
                size="md"
                style={circleButtonStyle}
                accessibilityLabel="Чат"
                onPress={(e) => {
                  e?.stopPropagation?.();
                  if (onChatPress) {
                    onChatPress();
                  } else {
                    toast.info("Чат", "Перехід у розділ повідомлень");
                  }
                }}
              >
                <ButtonIcon as={ChatIcon} size={16} />
              </SubtleCircleButton>

              <SubtleCircleButton
                size="md"
                style={circleButtonStyle}
                isDisabled={!hasEmail}
                accessibilityLabel="Email"
                onPress={(e) => {
                  e?.stopPropagation?.();
                  if (!hasEmail) return;
                  Linking.openURL(`mailto:${trimmedEmail}`).catch(() =>
                    toast.error(
                      "Помилка",
                      "Не вдалося відкрити поштовий клієнт",
                    ),
                  );
                }}
              >
                <ButtonIcon as={MailIcon} size={16} />
              </SubtleCircleButton>

              <SubtleCircleButton
                size="md"
                style={circleButtonStyle}
                isDisabled={!hasPhone}
                accessibilityLabel="Дзвінок"
                onPress={(e) => {
                  e?.stopPropagation?.();
                  if (!hasPhone) return;
                  Linking.openURL(`tel:${trimmedPhone}`).catch(() =>
                    toast.error("Помилка", "Не вдалося здійснити дзвінок"),
                  );
                }}
              >
                <ButtonIcon as={PhoneIcon} size={16} />
              </SubtleCircleButton>
            </HStack>
          </VStack>
        )}
      </VStack>
    </Card>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={style}>
        {cardContent}
      </TouchableOpacity>
    );
  }

  return cardContent;
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 14,
    paddingVertical: 24,
    height: 240,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  headerBlock: {
    flex: 1,
    alignItems: "center",
    width: "100%",
  },
  nameBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  centeredText: {
    textAlign: "center",
    width: "100%",
  },
  footerBlock: {
    marginTop: "auto",
    width: "100%",
  },
  actionButtonsRow: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
});
