import { TaskCardItem } from "@/components/screens/tasks/task-card-item";
import {
  Card,
  EmptyState,
  HStack,
  SearchInputBar,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { TaskItem } from "@/data/mock-data";
import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, TouchableOpacity } from "react-native";

interface CaseTasksScreenProps {
  caseId: string;
  tasks: TaskItem[];
  role: "lawyer" | "client" | null;
  onSelectTask: (taskId: string) => void;
}

export function CaseTasksScreen({
  caseId,
  tasks,
  role,
  onSelectTask,
}: CaseTasksScreenProps) {
  const { isDark, colors } = useBaseTheme();
  const { updateTaskInCase, deleteTaskInCase } = useAppData();

  const [searchQuery, setSearchQuery] = useState("");
  const [isCompletedOpen, setIsCompletedOpen] = useState(false);

  const visibleTasks = tasks.filter((t) => {
    if (role === "client" && t.isInternal) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return t.title.toLowerCase().includes(q);
  });

  const activeTasks = visibleTasks
    .filter((t) => t.status !== "Виконано")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const completedTasks = visibleTasks
    .filter((t) => t.status === "Виконано")
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate));

  const handleToggleComplete = (task: TaskItem) => {
    const nextStatus = task.status === "Виконано" ? "Активна" : "Виконано";
    updateTaskInCase(caseId, task.id, { status: nextStatus });
    if (nextStatus === "Виконано") {
      toast.info("Виконано", "Задачу переведено у статус «Виконано»!");
    } else {
      toast.info("Активна", "Задачу повернуто в активні!");
    }
  };

  const handleDeleteTask = (task: TaskItem) => {
    Alert.alert(
      "Видалити задачу?",
      "Задачу буде переміщено в архів (Soft Delete).",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            deleteTaskInCase(caseId, task.id);
            toast.success("Видалено", "Задачу видалено.");
          },
        },
      ]
    );
  };

  const renderTaskItem = (task: TaskItem) => (
    <TaskCardItem
      key={task.id}
      task={task}
      isDark={isDark}
      onPress={() => onSelectTask(task.id)}
      onToggleComplete={() => handleToggleComplete(task)}
      onDelete={role === "lawyer" ? () => handleDeleteTask(task) : undefined}
    />
  );

  const isFullyEmpty =
    activeTasks.length === 0 && !searchQuery.trim() && !isCompletedOpen;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        isFullyEmpty && styles.emptyContainer,
      ]}
    >
      {visibleTasks.length > 0 && (
        <SearchInputBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Пошук завдання..."
          style={styles.searchBar}
        />
      )}

      <VStack space="md">
        {activeTasks.length === 0 ? (
          searchQuery.trim() ? (
            <Card variant="elevated">
              <Text size="sm" subtle style={styles.emptyText}>
                Активних завдань за цими критеріями не знайдено.
              </Text>
            </Card>
          ) : (
            <EmptyState
              image={EMPTY_STATE_IMAGES.tasks}
              title="Активних завдань поки немає"
              description="Створіть нове завдання по цій справі, щоб нічого не пропустити."
            />
          )
        ) : (
          activeTasks.map(renderTaskItem)
        )}

        {completedTasks.length > 0 && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsCompletedOpen((prev) => !prev)}
            style={styles.completedToggleRow}
          >
            <HStack space="xs" style={styles.completedToggleInner}>
              <Text size="sm" subtle weight="medium">
                {isCompletedOpen
                  ? `Сховати виконані (${completedTasks.length})`
                  : `Показати виконані (${completedTasks.length})`}
              </Text>
              {isCompletedOpen ? (
                <ChevronUpIcon size={16} color={colors.textSecondary} />
              ) : (
                <ChevronDownIcon size={16} color={colors.textSecondary} />
              )}
            </HStack>
          </TouchableOpacity>
        )}

        {isCompletedOpen && (
          <VStack space="md">
            {completedTasks.length === 0 ? (
              <Card variant="elevated">
                <Text size="sm" subtle style={styles.emptyText}>
                  {searchQuery.trim()
                    ? "Виконаних завдань за цими критеріями не знайдено."
                    : "Виконаних завдань поки немає."}
                </Text>
              </Card>
            ) : (
              completedTasks.map(renderTaskItem)
            )}
          </VStack>
        )}
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  searchBar: {
    marginBottom: 14,
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: 12,
  },
  completedToggleRow: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  completedToggleInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
});
