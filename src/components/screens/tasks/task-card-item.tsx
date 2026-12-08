import { Card, HStack, Text, VStack } from "@/components/ui";
import { ClockIcon, FlameIcon, LockIcon } from "@/components/ui/icons";
import { TaskItem } from "@/data/mock-data";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

export type EnrichedTask = TaskItem & {
  caseId: string;
  caseNumber: string;
  caseTitle: string;
};

export type TaskFilter =
  | "Актуальні"
  | "На сьогодні"
  | "Виконані"
  | "Не виконані";

export const TASK_FILTERS: readonly TaskFilter[] = [
  "Актуальні",
  "На сьогодні",
  "Виконані",
  "Не виконані",
];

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

export function getDueDateInfo(
  dueDateStr: string,
  isCompleted: boolean
): { remainingText: string; isUrgent: boolean; isOverdue: boolean } {
  if (isCompleted) {
    return { remainingText: "", isUrgent: false, isOverdue: false };
  }
  const parts = dueDateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return { remainingText: "", isUrgent: false, isOverdue: false };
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
      isUrgent: false,
      isOverdue: true,
    };
  }
  if (diffDays === 0) {
    return { remainingText: "сьогодні", isUrgent: true, isOverdue: false };
  }
  return {
    remainingText: `залишилось ${diffDays} ${pluralizeDays(diffDays)}`,
    isUrgent: diffDays < 3,
    isOverdue: false,
  };
}

export function TaskCardItem({
  task,
  subtitle,
  isDark,
  onPress,
}: {
  task: TaskItem;
  subtitle?: string;
  isDark: boolean;
  onPress: () => void;
}) {
  const isCompleted = task.status === "Виконано";
  const { remainingText, isUrgent, isOverdue } = getDueDateInfo(
    task.dueDate,
    isCompleted
  );

  const dateTextColor = isCompleted
    ? isDark
      ? "#9B9B9B"
      : "#787774"
    : isOverdue
    ? isDark
      ? "#FF7369"
      : "#D44C47"
    : isUrgent
    ? "#D9730D"
    : isDark
    ? "#529CCA"
    : "#2383E2";

  const datePillBg = isCompleted
    ? "transparent"
    : isOverdue
    ? isDark
      ? "rgba(239, 68, 68, 0.22)"
      : "rgba(220, 38, 38, 0.12)"
    : isUrgent
    ? isDark
      ? "#36291F"
      : "#FAEBDD"
    : isDark
    ? "rgba(59, 130, 246, 0.22)"
    : "rgba(35, 131, 226, 0.12)";

  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
      <Card
        variant="elevated"
        style={[
          styles.taskCard,
          isCompleted && {
            opacity: 0.55,
            backgroundColor: isDark
              ? "rgba(30, 41, 59, 0.5)"
              : "rgba(241, 245, 249, 0.75)",
          },
        ]}
      >
        <VStack space="xs">
          <HStack style={styles.justifyBetween}>
            <HStack space="2xs" style={styles.alignCenter}>
              {task.isInternal && <LockIcon size={14} color="#9B9A97" />}
              <View
                style={[styles.dueDatePill, { backgroundColor: datePillBg }]}
              >
                <Text
                  size="xs"
                  weight="bold"
                  style={{ color: dateTextColor }}
                >
                  До {task.dueDate}
                </Text>
              </View>
            </HStack>

            {remainingText ? (
              <HStack space="2xs" style={styles.alignCenter}>
                <Text
                  size="xs"
                  weight="semibold"
                  style={{ color: dateTextColor }}
                >
                  {remainingText}
                </Text>
                {isOverdue ? (
                  <ClockIcon size={14} color={dateTextColor} />
                ) : isUrgent ? (
                  <FlameIcon size={14} color="#D9730D" />
                ) : null}
              </HStack>
            ) : null}
          </HStack>

          <Text
            size="md"
            weight="semibold"
            numberOfLines={2}
            style={styles.taskTitle}
          >
            {task.title}
          </Text>

          {subtitle ? (
            <Text size="xs" subtle numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </VStack>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  taskCard: {
    padding: 14,
  },
  taskTitle: {
    marginTop: 4,
    marginBottom: 2,
  },
  dueDatePill: {
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 4,
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
  },
});
