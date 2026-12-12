import {
  Badge,
  BadgeText,
  ButtonIcon,
  ButtonText,
  Card,
  Heading,
  HStack,
  PrimaryButton,
  SecondaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  LockIcon,
} from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import {
  ChevronRight,
  Hourglass,
  RotateCcw,
  Scroll,
  Send,
  User,
  X,
} from "lucide-react-native";
import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import {
  EnrichedTask,
  formatTaskCreatedAt,
  formatTaskDueDate,
  getDueDateInfo,
} from "./task-card-item";

interface TaskDetailScreenProps {
  task: EnrichedTask;
  onOpenCaseDetail?: (caseId: string) => void;
}

export function TaskDetailScreen({
  task,
  onOpenCaseDetail,
}: TaskDetailScreenProps) {
  const { updateTaskInCase } = useAppData();
  const { role } = useRole();
  const { isDark, colors } = useBaseTheme();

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
  const deadlineLabel = isInactive
    ? `До ${formattedDate}`
    : pillPrefix
    ? `До ${formattedDate} • ${pillPrefix}`
    : `До ${formattedDate}`;

  const createdAtText = formatTaskCreatedAt(task.createdAtIso);

  const statusTag = isCompleted
    ? colors.tags.success
    : isRejected
    ? colors.tags.error
    : isPending
    ? colors.tags.warning
    : isDraft
    ? colors.tags.muted
    : colors.tags.info;

  const deadlineTag = isInactive
    ? colors.tags.muted
    : isOverdue
    ? colors.tags.error
    : isUrgent
    ? colors.tags.warning
    : colors.tags.info;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {/* 1. BADGES ROW */}
      <View style={styles.badgesRow}>
        <View style={[styles.pillBadge, { backgroundColor: statusTag.bg }]}>
          <View
            style={[styles.statusDot, { backgroundColor: statusTag.text }]}
          />
          <Text size="xs" weight="semibold" style={{ color: statusTag.text }}>
            {task.status}
          </Text>
        </View>

        <View style={[styles.pillBadge, { backgroundColor: deadlineTag.bg }]}>
          {isOverdue ? (
            <ClockIcon size={13} color={deadlineTag.text} />
          ) : isUrgent && !isInactive ? (
            <Hourglass size={13} color={deadlineTag.text} />
          ) : (
            <CalendarIcon size={13} color={deadlineTag.text} />
          )}
          <Text size="xs" weight="semibold" style={{ color: deadlineTag.text }}>
            {deadlineLabel}
          </Text>
        </View>

        {role === "lawyer" && task.proposedByClient && (
          <View
            style={[
              styles.pillBadge,
              { backgroundColor: colors.tags.purple.bg },
            ]}
          >
            <User size={13} color={colors.tags.purple.text} />
            <Text
              size="xs"
              weight="semibold"
              style={{ color: colors.tags.purple.text }}
            >
              Від клієнта
            </Text>
          </View>
        )}

        {task.isInternal && (
          <Badge action="muted">
            <HStack space="2xs" style={styles.alignCenter}>
              <LockIcon size={11} color={colors.textSecondary} />
              <BadgeText action="muted">Внутрішня</BadgeText>
            </HStack>
          </Badge>
        )}
      </View>

      {/* 2. CREATED AT & TITLE */}
      <VStack space="xs" style={styles.titleBlock}>
        {Boolean(createdAtText) && (
          <Text size="xs" subtle>
            {createdAtText}
          </Text>
        )}

        <Heading size="lg" style={styles.titleHeading}>
          {task.title}
        </Heading>
      </VStack>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* 4. LINKED CASE */}
      <VStack space="sm">
        <Text size="xs" subtle weight="medium">
          Пов&apos;язана справа
        </Text>

        {task.caseId ? (
          <TouchableOpacity
            activeOpacity={0.75}
            disabled={!onOpenCaseDetail}
            onPress={() => onOpenCaseDetail?.(task.caseId)}
          >
            <Card variant="elevated" style={styles.caseCard}>
              <HStack space="md" style={styles.caseCardRow}>
                <View
                  style={[
                    styles.caseIconCircle,
                    { backgroundColor: colors.tags.info.bg },
                  ]}
                >
                  <Scroll size={20} color={colors.tags.info.text} />
                </View>

                <VStack space="2xs" style={styles.flex1}>
                  <Text size="md" weight="semibold" style={styles.caseTitle}>
                    {task.caseTitle}
                  </Text>
                  <Text size="xs" subtle numberOfLines={1}>
                    № {task.caseNumber}
                    {task.caseStatus ? ` • ${task.caseStatus}` : ""}
                  </Text>
                </VStack>

                {onOpenCaseDetail && (
                  <ChevronRight size={18} color={colors.textTertiary} />
                )}
              </HStack>
            </Card>
          </TouchableOpacity>
        ) : (
          <Text size="xs" subtle>
            Задача не прив&apos;язана до жодної справи.
          </Text>
        )}
      </VStack>

      {/* 5. ACTION BUTTONS */}
      {role === "lawyer" && (
        <View style={styles.actionSection}>
          {isPending ? (
            <View style={styles.reviewButtonsRow}>
              <Pressable
                onPress={() => {
                  updateTaskInCase(task.caseId, task.id, { status: "Активна" });
                  toast.success("Прийнято", "Задачу прийнято в роботу!");
                }}
                style={({ pressed }) => [
                  styles.reviewButton,
                  {
                    backgroundColor: isDark ? "#16B364" : "#16A34A",
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <CheckIcon size={18} color="#FFFFFF" strokeWidth={2.4} />
                <Text
                  size="md"
                  weight="semibold"
                  style={styles.completeButtonText}
                >
                  Прийняти
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  updateTaskInCase(task.caseId, task.id, {
                    status: "Відхилена",
                  });
                  toast.info("Відхилено", "Задачу відхилено.");
                }}
                style={({ pressed }) => [
                  styles.reviewButton,
                  {
                    backgroundColor: isDark ? "#DC2626" : "#EF4444",
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <X size={18} color="#FFFFFF" strokeWidth={2.4} />
                <Text
                  size="md"
                  weight="semibold"
                  style={styles.completeButtonText}
                >
                  Відхилити
                </Text>
              </Pressable>
            </View>
          ) : !isInactive ? (
            <Pressable
              onPress={() => {
                updateTaskInCase(task.caseId, task.id, { status: "Виконано" });
                toast.info("Виконано", "Задачу переведено у статус «Виконано»!");
              }}
              style={({ pressed }) => [
                styles.completeButton,
                {
                  backgroundColor: isDark ? "#16B364" : "#16A34A",
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <CheckIcon size={18} color="#FFFFFF" strokeWidth={2.4} />
              <Text size="md" weight="semibold" style={styles.completeButtonText}>
                Позначити виконаним
              </Text>
            </Pressable>
          ) : (
            <SecondaryButton
              size="md"
              style={styles.secondaryActionButton}
              onPress={() => {
                updateTaskInCase(task.caseId, task.id, { status: "Активна" });
                toast.info("Активна", "Задачу повернуто в активні!");
              }}
            >
              <ButtonIcon as={RotateCcw} size={16} />
              <ButtonText>Повернути в активні</ButtonText>
            </SecondaryButton>
          )}
        </View>
      )}

      {role === "client" && isDraft && (
        <View style={styles.actionSection}>
          <PrimaryButton
            size="lg"
            style={styles.secondaryActionButton}
            onPress={() => {
              updateTaskInCase(task.caseId, task.id, { status: "На розгляді" });
              toast.success(
                "Відправлено",
                "Завдання відправлено адвокату на розгляд!"
              );
            }}
          >
            <ButtonIcon as={Send} size={17} />
            <ButtonText>Відправити адвокату</ButtonText>
          </PrimaryButton>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  pillBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderCurve: "continuous",
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  titleBlock: {
    marginTop: 18,
  },
  titleHeading: {
    lineHeight: 26,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
    marginVertical: 20,
  },
  caseCard: {
    padding: 16,
  },
  caseCardRow: {
    alignItems: "center",
  },
  caseIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  caseTitle: {
    lineHeight: 20,
  },
  actionSection: {
    marginTop: 20,
  },
  reviewButtonsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  reviewButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    borderCurve: "continuous",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
  },
  completeButton: {
    width: "100%",
    minHeight: 50,
    borderRadius: 14,
    borderCurve: "continuous",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  completeButtonText: {
    color: "#FFFFFF",
  },
  secondaryActionButton: {
    width: "100%",
  },
  alignCenter: {
    alignItems: "center",
    gap: 4,
  },
  flex1: {
    flex: 1,
  },
});
