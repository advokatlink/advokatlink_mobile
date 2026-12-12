import { Card, HStack, Text, useBaseTheme } from "@/components/ui";
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  FlameIcon,
  LockIcon,
  TrashIcon,
} from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import { TaskItem } from "@/data/mock-data";
import { FileEdit, Hourglass, RotateCcw, Scroll, User, X } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import ReanimatedSwipeable, {
  SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

export type EnrichedTask = TaskItem & {
  caseId: string;
  caseNumber: string;
  caseTitle: string;
  caseStatus?: string;
};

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

export function formatTaskDueDate(dueDateStr: string): string {
  const parts = dueDateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return dueDateStr;
  }
  const [year, month, day] = parts;
  const monthName = UK_MONTHS_GENITIVE[month - 1];
  if (!monthName) return dueDateStr;
  return `${day} ${monthName} ${year}`;
}

export function formatTaskCreatedAt(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.getDate();
  const monthName = UK_MONTHS_GENITIVE[d.getMonth()] ?? "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `Створено: ${day} ${monthName} в ${hh}:${mm}`;
}

export function getLocalTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function pluralizeDays(days: number): string {
  const abs = Math.abs(days);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 19) return "днів";
  if (mod10 === 1) return "день";
  if (mod10 >= 2 && mod10 <= 4) return "дні";
  return "днів";
}

function formatRemainingDays(days: number): string {
  const abs = Math.abs(days);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  const verb = mod10 === 1 && mod100 !== 11 ? "Залишився" : "Залишилось";
  return `${verb} ${abs} ${pluralizeDays(abs)}`;
}

export function getDueDateInfo(
  dueDateStr: string,
  isCompleted: boolean
): {
  remainingText: string;
  pillPrefix: string;
  isUrgent: boolean;
  isOverdue: boolean;
} {
  if (isCompleted) {
    return {
      remainingText: "",
      pillPrefix: "Виконано",
      isUrgent: false,
      isOverdue: false,
    };
  }
  const parts = dueDateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return {
      remainingText: "",
      pillPrefix: "",
      isUrgent: false,
      isOverdue: false,
    };
  }
  const [year, month, day] = parts;
  const dueDate = new Date(year, month - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    const overdue = Math.abs(diffDays);
    return {
      remainingText: `протерміновано ${overdue} ${pluralizeDays(overdue)}`,
      pillPrefix: "Протерміновано",
      isUrgent: false,
      isOverdue: true,
    };
  }
  if (diffDays === 0) {
    return {
      remainingText: "сьогодні",
      pillPrefix: "Сьогодні",
      isUrgent: true,
      isOverdue: false,
    };
  }
  const remaining = formatRemainingDays(diffDays);
  return {
    remainingText: remaining.toLowerCase(),
    pillPrefix: remaining,
    isUrgent: diffDays < 3,
    isOverdue: false,
  };
}

interface RightSwipeActionsProps {
  progress: SharedValue<number>;
  isCompleted: boolean;
  swipeableMethods: SwipeableMethods;
  onToggleComplete?: () => void;
  onDelete?: () => void;
}

function RightSwipeActions({
  progress,
  isCompleted,
  swipeableMethods,
  onToggleComplete,
  onDelete,
}: RightSwipeActionsProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.value,
      [0, 0.12, 1],
      [0, 1, 1],
      Extrapolation.CLAMP
    ),
  }));

  return (
    <Animated.View style={[styles.swipeActionsWrapper, animatedStyle]}>
      <View style={styles.swipeActionsCard}>
        {onToggleComplete && (
          <Pressable
            onPress={() => {
              swipeableMethods.close();
              onToggleComplete();
            }}
            style={({ pressed }) => [
              styles.swipeActionBtn,
              styles.completeActionBtn,
              pressed && styles.swipeActionPressed,
            ]}
          >
            {isCompleted ? (
              <RotateCcw size={22} color="#FFFFFF" />
            ) : (
              <CheckIcon size={22} color="#FFFFFF" strokeWidth={2.5} />
            )}
            <Text size="xs" weight="semibold" style={styles.swipeActionLabel}>
              {isCompleted ? "Активна" : "Виконано"}
            </Text>
          </Pressable>
        )}

        {onDelete && (
          <Pressable
            onPress={() => {
              swipeableMethods.close();
              onDelete();
            }}
            style={({ pressed }) => [
              styles.swipeActionBtn,
              styles.deleteActionBtn,
              pressed && styles.swipeActionPressed,
            ]}
          >
            <TrashIcon size={22} color="#FFFFFF" />
            <Text size="xs" weight="semibold" style={styles.swipeActionLabel}>
              Видалити
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

export interface TaskCardItemProps {
  task: TaskItem;
  caseTitle?: string;
  caseNumber?: string;
  isDark: boolean;
  onPress: () => void;
  onToggleComplete?: () => void;
  onDelete?: () => void;
}

export function TaskCardItem({
  task,
  caseTitle,
  caseNumber,
  isDark,
  onPress,
  onToggleComplete,
  onDelete,
}: TaskCardItemProps) {
  const { colors } = useBaseTheme();
  const { role } = useRole();
  const isCompleted = task.status === "Виконано";
  const isRejected = task.status === "Відхилена";
  const isPending = task.status === "На розгляді";
  const isDraft = task.status === "Чернетка";
  const isInactive = isCompleted || isRejected;
  const { pillPrefix, isUrgent, isOverdue } = getDueDateInfo(
    task.dueDate,
    isInactive
  );

  const formattedDate = formatTaskDueDate(task.dueDate);
  const pillLabel = isCompleted
    ? `${formattedDate} • Виконано`
    : isRejected
    ? `${formattedDate} • Відхилена`
    : isPending
    ? `${formattedDate} • На розгляді`
    : isDraft
    ? `${formattedDate} • Чернетка`
    : pillPrefix
    ? `${formattedDate} • ${pillPrefix}`
    : formattedDate;

  const accentColor = isCompleted
    ? isDark
      ? "#22C55E"
      : "#16A34A"
    : isRejected
    ? isDark
      ? "#EF4444"
      : "#DC2626"
    : isPending
    ? "#F59E0B"
    : isDraft
    ? isDark
      ? "#6B7280"
      : "#9CA3AF"
    : isOverdue
    ? "#EF4444"
    : isUrgent
    ? "#F59E0B"
    : "#3B82F6";

  const pillTextColor = isCompleted
    ? isDark
      ? "#4ADE80"
      : "#15803D"
    : isRejected
    ? isDark
      ? "#FF7369"
      : "#D44C47"
    : isPending
    ? isDark
      ? "#F59E0B"
      : "#D9730D"
    : isDraft
    ? colors.tags.muted.text
    : isOverdue
    ? isDark
      ? "#FF7369"
      : "#D44C47"
    : isUrgent
    ? isDark
      ? "#F59E0B"
      : "#D9730D"
    : isDark
    ? "#60A5FA"
    : "#2383E2";

  const pillBg = isCompleted
    ? isDark
      ? "rgba(34, 197, 94, 0.16)"
      : "rgba(22, 163, 74, 0.12)"
    : isRejected
    ? isDark
      ? "rgba(239, 68, 68, 0.2)"
      : "rgba(220, 38, 38, 0.12)"
    : isPending
    ? isDark
      ? "rgba(245, 158, 11, 0.18)"
      : "#FAEBDD"
    : isDraft
    ? colors.tags.muted.bg
    : isOverdue
    ? isDark
      ? "rgba(239, 68, 68, 0.2)"
      : "rgba(220, 38, 38, 0.12)"
    : isUrgent
    ? isDark
      ? "rgba(245, 158, 11, 0.18)"
      : "#FAEBDD"
    : isDark
    ? "rgba(59, 130, 246, 0.2)"
    : "rgba(35, 131, 226, 0.12)";

  const hasCaseFooter = Boolean(caseTitle || caseNumber);
  const caseFooterText =
    caseTitle && caseNumber
      ? `${caseTitle} • № ${caseNumber}`
      : caseNumber
      ? `№ ${caseNumber}`
      : caseTitle ?? "";

  const cardContent = (
    <Pressable onPress={onPress}>
      <Card variant="elevated" style={styles.taskCard}>
        <View style={[styles.cardInner, isInactive && styles.completedContent]}>
          <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

          <View style={styles.cardBody}>
            <HStack style={styles.topRow}>
              <HStack space="xs" style={styles.topRowBadges}>
                <View style={[styles.statusPill, { backgroundColor: pillBg }]}>
                  {isCompleted ? (
                    <CheckIcon size={13} color={pillTextColor} />
                  ) : isRejected ? (
                    <X size={13} color={pillTextColor} />
                  ) : isPending ? (
                    <Hourglass size={13} color={pillTextColor} />
                  ) : isDraft ? (
                    <FileEdit size={13} color={pillTextColor} />
                  ) : isOverdue ? (
                    <ClockIcon size={13} color={pillTextColor} />
                  ) : isUrgent ? (
                    <FlameIcon size={13} color={pillTextColor} />
                  ) : (
                    <CalendarIcon size={13} color={pillTextColor} />
                  )}
                  <Text
                    size="xs"
                    weight="semibold"
                    numberOfLines={1}
                    style={{ color: pillTextColor }}
                  >
                    {pillLabel}
                  </Text>
                </View>

                {role === "lawyer" && task.proposedByClient && (
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: colors.tags.purple.bg },
                    ]}
                  >
                    <User size={12} color={colors.tags.purple.text} />
                    <Text
                      size="xs"
                      weight="semibold"
                      numberOfLines={1}
                      style={{ color: colors.tags.purple.text }}
                    >
                      Від клієнта
                    </Text>
                  </View>
                )}
              </HStack>

              {task.isInternal && (
                <LockIcon size={14} color={colors.textTertiary} />
              )}
            </HStack>

            <Text
              size="md"
              weight="semibold"
              numberOfLines={2}
              style={styles.taskTitle}
            >
              {task.title}
            </Text>

            {hasCaseFooter && (
              <>
                <View
                  style={[styles.divider, { backgroundColor: colors.border }]}
                />
                <HStack space="2xs" style={styles.caseFooterRow}>
                  <Scroll size={13} color={colors.textTertiary} />
                  <Text
                    size="xs"
                    subtle
                    numberOfLines={1}
                    style={styles.caseFooterText}
                  >
                    {caseFooterText}
                  </Text>
                </HStack>
              </>
            )}
          </View>
        </View>
      </Card>
    </Pressable>
  );

  if (!onToggleComplete && !onDelete) {
    return cardContent;
  }

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      childrenContainerStyle={styles.swipeChildren}
      renderRightActions={(progress, _translation, swipeableMethods) => (
        <RightSwipeActions
          progress={progress}
          isCompleted={isInactive}
          swipeableMethods={swipeableMethods}
          onToggleComplete={onToggleComplete}
          onDelete={onDelete}
        />
      )}
    >
      {cardContent}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  taskCard: {
    padding: 0,
  },
  completedContent: {
    opacity: 0.55,
  },
  cardInner: {
    flexDirection: "row",
    borderRadius: 16,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  accentBar: {
    width: 4,
  },
  cardBody: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  topRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  topRowBadges: {
    flex: 1,
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 6,
  },
  taskTitle: {
    lineHeight: 22,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
  },
  caseFooterRow: {
    alignItems: "center",
    gap: 6,
  },
  caseFooterText: {
    flex: 1,
  },
  swipeChildren: {
    zIndex: 2,
  },
  swipeActionsWrapper: {
    paddingLeft: 10,
    flexDirection: "row",
  },
  swipeActionsCard: {
    flexDirection: "row",
    borderRadius: 16,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  swipeActionBtn: {
    width: 96,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  completeActionBtn: {
    backgroundColor: "#22C55E",
  },
  deleteActionBtn: {
    backgroundColor: "#FF3B30",
  },
  swipeActionPressed: {
    opacity: 0.85,
  },
  swipeActionLabel: {
    color: "#FFFFFF",
  },
});
