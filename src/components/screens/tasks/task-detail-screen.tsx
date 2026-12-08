import {
  Badge,
  BadgeText,
  Box,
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
import { LockIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { EnrichedTask } from "./task-card-item";

interface TaskDetailScreenProps {
  task: EnrichedTask;
  onOpenCaseDetail?: (caseId: string) => void;
}

export function TaskDetailScreen({
  task,
  onOpenCaseDetail,
}: TaskDetailScreenProps) {
  const { approveTask, updateTaskInCase } = useAppData();
  const { isDark, colors } = useBaseTheme();

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="md">
        <Card variant="elevated" style={styles.detailCard}>
          <VStack space="md">
            <HStack style={styles.justifyBetween}>
              <HStack space="xs" style={styles.alignCenter}>
                {task.isInternal && <LockIcon size={15} color="#9B9A97" />}
                <Badge
                  action={
                    task.status === "Виконано"
                      ? "success"
                      : task.status === "Очікує погодження"
                      ? "warning"
                      : "info"
                  }
                >
                  <BadgeText
                    action={
                      task.status === "Виконано"
                        ? "success"
                        : task.status === "Очікує погодження"
                        ? "warning"
                        : "info"
                    }
                  >
                    {task.status}
                  </BadgeText>
                </Badge>
              </HStack>

              {task.isInternal && (
                <Badge action="muted">
                  <BadgeText action="muted">Внутрішня задача</BadgeText>
                </Badge>
              )}
            </HStack>

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ЗМІСТ ЗАДАЧІ
              </Text>
              <Heading size="md">{task.title}</Heading>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ТЕРМІН ВИКОНАННЯ
              </Text>
              <Text size="sm" weight="bold">
                📅 До {task.dueDate}
              </Text>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="xs">
              <Text size="2xs" subtle weight="semibold">
                ПРИВ&apos;ЯЗКА ДО СПРАВИ
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => onOpenCaseDetail?.(task.caseId)}
              >
                <Box
                  style={[
                    styles.caseBox,
                    { backgroundColor: isDark ? "#202020" : "#E7F3F8" },
                  ]}
                >
                  <Text
                    size="xs"
                    weight="bold"
                    style={{ color: "#2383E2" }}
                  >
                    Справа № {task.caseNumber}
                  </Text>
                  <Text size="xs" subtle>
                    {task.caseTitle}
                  </Text>
                </Box>
              </TouchableOpacity>
            </VStack>
          </VStack>
        </Card>

        <HStack space="sm">
          {task.status === "Очікує погодження" && (
            <PrimaryButton
              size="sm"
              style={styles.flex1}
              onPress={() => approveTask(task.caseId, task.id)}
            >
              <ButtonText>Погодити завдання</ButtonText>
            </PrimaryButton>
          )}

          {task.status !== "Виконано" && (
            <SecondaryButton
              size="sm"
              style={styles.flex1}
              onPress={() => {
                updateTaskInCase(task.caseId, task.id, { status: "Виконано" });
                toast.info("Виконано", "Задачу переведено у статус «Виконано»!");
              }}
            >
              <ButtonText>Позначити виконаним</ButtonText>
            </SecondaryButton>
          )}
        </HStack>
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  detailCard: {
    padding: 18,
  },
  divider: {
    height: 1,
    width: "100%",
  },
  caseBox: {
    padding: 12,
    borderRadius: 16,
    borderCurve: "continuous",
    gap: 2,
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
  },
  flex1: {
    flex: 1,
  },
});
