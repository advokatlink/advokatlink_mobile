import {
  Badge,
  BadgeText,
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
import { CaseItem, TaskItem } from "@/data/mock-data";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

interface CaseTaskDetailScreenProps {
  caseItem: CaseItem;
  task: TaskItem;
}

export function CaseTaskDetailScreen({
  caseItem,
  task,
}: CaseTaskDetailScreenProps) {
  const { approveTask, updateTaskInCase } = useAppData();
  const { colors } = useBaseTheme();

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

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                СПРАВА
              </Text>
              <Text size="xs" weight="semibold">
                № {caseItem.caseNumber} — {caseItem.title}
              </Text>
            </VStack>
          </VStack>
        </Card>

        <HStack space="sm">
          {task.status === "Очікує погодження" && (
            <PrimaryButton
              size="sm"
              style={styles.flex1}
              onPress={() => approveTask(caseItem.id, task.id)}
            >
              <ButtonText>Погодити задачу</ButtonText>
            </PrimaryButton>
          )}

          {task.status !== "Виконано" && (
            <SecondaryButton
              size="sm"
              style={styles.flex1}
              onPress={() => {
                updateTaskInCase(caseItem.id, task.id, { status: "Виконано" });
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
    paddingBottom: 40,
  },
  detailCard: {
    padding: 18,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  divider: {
    height: 1,
    width: "100%",
  },
  flex1: {
    flex: 1,
  },
});
