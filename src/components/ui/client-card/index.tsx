import { toast } from "@/context/toast-context";
import {
  Linking,
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { Avatar, splitFullName } from "../avatar";
import { ButtonIcon, SubtleCircleButton } from "../button";
import { Card } from "../card";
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

  const callCircleButtonStyle = ({
    pressed,
  }: {
    pressed: boolean;
  }): ViewStyle =>
    hasPhone
      ? {
          backgroundColor: isDark
            ? pressed
              ? "#129B56"
              : "#16B364"
            : pressed
              ? "#15803D"
              : "#16A34A",
        }
      : circleButtonStyle({ pressed });

  const cardContent = (
    <Card
      variant="elevated"
      style={[styles.card, cardStyle, !onPress && style]}
    >
      <HStack style={styles.row}>
        <HStack style={styles.identityBlock}>
          <Avatar
            {...splitFullName(name)}
            size={40}
            colorIndex={avatarColorIndex}
          />
          <VStack space="2xs" style={styles.nameBlock}>
            <Text
              size="sm"
              weight="semibold"
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {name}
            </Text>
            {caption ? (
              <Text
                size="xs"
                subtle
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {caption}
              </Text>
            ) : null}
          </VStack>
        </HStack>

        {showActions && (
          <>
            <View
              style={[
                styles.verticalDivider,
                { backgroundColor: colors.border },
              ]}
            />
            <HStack style={styles.actionButtonsRow}>
              <SubtleCircleButton
                size="sm"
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
                <ButtonIcon as={ChatIcon} size={15} />
              </SubtleCircleButton>

              <SubtleCircleButton
                size="sm"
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
                <ButtonIcon as={MailIcon} size={15} />
              </SubtleCircleButton>

              <SubtleCircleButton
                size="sm"
                style={callCircleButtonStyle}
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
                <ButtonIcon
                  as={PhoneIcon}
                  size={15}
                  color={hasPhone ? "#FFFFFF" : undefined}
                />
              </SubtleCircleButton>
            </HStack>
          </>
        )}
      </HStack>
    </Card>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        style={[styles.touchable, style]}
      >
        {cardContent}
      </TouchableOpacity>
    );
  }

  return cardContent;
}

const styles = StyleSheet.create({
  touchable: {
    width: "100%",
  },
  card: {
    width: "100%",
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  row: {
    width: "100%",
    alignItems: "center",
  },
  identityBlock: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: 10,
  },
  nameBlock: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  verticalDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 10,
    opacity: 0.75,
  },
  actionButtonsRow: {
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
});
