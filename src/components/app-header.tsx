import {
  HStack,
  Heading,
  IconButton,
  PrimaryCircleButton,
  SubtleCircleButton,
  Text,
  useBaseTheme,
} from "@/components/ui";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  EditIcon,
  MoreHorizontalIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/ui/icons";
import { Settings } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type HeaderRightAction =
  | "profile"
  | "edit"
  | "add"
  | "more"
  | "delete"
  | "confirm"
  | "calendar"
  | "none";
export type HeaderLeftAction = "add" | "chat" | "none";

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  leftAction?: HeaderLeftAction;
  onLeftPress?: () => void;
  leftBadge?: boolean;
  rightAction?: HeaderRightAction;
  onRightPress?: () => void;
  secondaryRightAction?: HeaderRightAction;
  onSecondaryRightPress?: () => void;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  leftAction = "none",
  onLeftPress,
  leftBadge = false,
  rightAction = "none",
  onRightPress,
  secondaryRightAction = "none",
  onSecondaryRightPress,
}: AppHeaderProps) {
  const { isDark, colors } = useBaseTheme();
  const insets = useSafeAreaInsets();
  const primaryCircleIconColor = isDark ? "#191919" : "#FFFFFF";
  const secondaryCircleIconColor = isDark ? "#FFFFFF" : "#191919";

  const renderActionButton = (
    action: HeaderRightAction,
    onPress?: () => void,
  ) => {
    if (action === "none" || !onPress) {
      return null;
    }

    if (action === "add") {
      return (
        <PrimaryCircleButton
          size="md"
          onPress={onPress}
          icon={<PlusIcon size={18} color={primaryCircleIconColor} />}
        />
      );
    }

    if (action === "confirm") {
      return (
        <PrimaryCircleButton
          size="md"
          onPress={onPress}
          icon={<CheckIcon size={18} color={primaryCircleIconColor} />}
        />
      );
    }

    if (action === "edit") {
      return (
        <SubtleCircleButton
          size="md"
          onPress={onPress}
          icon={<EditIcon size={16} color={secondaryCircleIconColor} />}
        />
      );
    }

    if (action === "more") {
      return (
        <SubtleCircleButton
          size="md"
          onPress={onPress}
          icon={
            <MoreHorizontalIcon size={16} color={secondaryCircleIconColor} />
          }
        />
      );
    }

    if (action === "profile") {
      return (
        <SubtleCircleButton
          size="md"
          onPress={onPress}
          icon={<Settings size={16} color={secondaryCircleIconColor} />}
        />
      );
    }

    if (action === "calendar") {
      return (
        <SubtleCircleButton
          size="md"
          onPress={onPress}
          icon={<CalendarIcon size={16} color={secondaryCircleIconColor} />}
        />
      );
    }

    if (action === "delete") {
      return (
        <IconButton
          variant="danger"
          size="md"
          onPress={onPress}
          icon={<TrashIcon size={16} color={colors.tags.error.text} />}
        />
      );
    }

    return null;
  };

  const secondaryRightButton = renderActionButton(
    secondaryRightAction,
    onSecondaryRightPress,
  );
  const primaryRightButton = renderActionButton(rightAction, onRightPress);
  const hasTwoRightButtons = Boolean(
    secondaryRightButton && primaryRightButton,
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bg,
          paddingTop: Math.max(insets.top, 8) + 4,
        },
      ]}
    >
      <HStack style={styles.bar}>
        <View
          style={[styles.sideItem, hasTwoRightButtons && styles.sideItemWide]}
        >
          {showBack && onBack ? (
            <IconButton
              variant="ghost"
              onPress={onBack}
              icon={<ArrowLeftIcon size={20} color={colors.text} />}
            />
          ) : leftAction === "add" && onLeftPress ? (
            <PrimaryCircleButton
              size="md"
              onPress={onLeftPress}
              icon={<PlusIcon size={18} color={primaryCircleIconColor} />}
            />
          ) : leftAction === "chat" && onLeftPress ? (
            <View style={styles.leftActionBadgeWrapper}>
              <SubtleCircleButton
                size="md"
                onPress={onLeftPress}
                accessibilityLabel="Чати"
                icon={<ChatIcon size={16} color={secondaryCircleIconColor} />}
              />
              {leftBadge ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.unreadDot,
                    {
                      backgroundColor: colors.tags.error.text,
                      borderColor: colors.bg,
                    },
                  ]}
                />
              ) : null}
            </View>
          ) : null}
        </View>

        <Animated.View
          key={`${title}-${subtitle ?? ""}`}
          entering={FadeIn.duration(160)}
          style={styles.centerItem}
        >
          <Heading
            size="md"
            weight="semibold"
            numberOfLines={1}
            style={styles.titleText}
          >
            {title}
          </Heading>
          {subtitle ? (
            <Text
              size="xs"
              subtle
              numberOfLines={1}
              style={styles.subtitleText}
            >
              {subtitle}
            </Text>
          ) : null}
        </Animated.View>

        <View
          style={[
            styles.sideItemRight,
            hasTwoRightButtons && styles.sideItemWide,
          ]}
        >
          <HStack style={styles.rightActionsRow}>
            {secondaryRightButton}
            {primaryRightButton}
          </HStack>
        </View>
      </HStack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    paddingHorizontal: 16,
    paddingVertical: 9,
    minHeight: 50,
    justifyContent: "center",
  },
  bar: {
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sideItem: {
    width: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  sideItemRight: {
    width: 40,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  sideItemWide: {
    width: 88,
  },
  leftActionBadgeWrapper: {
    position: "relative",
  },
  unreadDot: {
    position: "absolute",
    top: -1,
    right: -1,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 2,
  },
  rightActionsRow: {
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
  },
  centerItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  titleText: {
    textAlign: "center",
  },
  subtitleText: {
    textAlign: "center",
    lineHeight: 15,
    marginTop: 1,
  },
});
