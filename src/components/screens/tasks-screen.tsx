import {
  Badge,
  BadgeText,
  Box,
  Button,
  ButtonText,
  Card,
  Heading,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  LockIcon,
  SearchIcon,
  XIcon,
} from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { TaskItem } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export interface TasksNavState {
  mode: "list" | "detail" | "create" | "edit";
  taskTitle?: string | null;
}

interface TasksScreenProps {
  onOpenCaseDetail?: (caseId: string) => void;
  onTasksNavChange?: (nav: TasksNavState) => void;
  activeTasksNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

type EnrichedTask = TaskItem & {
  caseId: string;
  caseNumber: string;
  caseTitle: string;
};

export function TasksScreen({
  onOpenCaseDetail,
  onTasksNavChange,
  activeTasksNavRef,
  headerActionRef,
}: TasksScreenProps) {
  const { cases, proposeTask, approveTask, updateTaskInCase } = useAppData();
  const { role } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Top filter & search bar state
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    "Всі" | "В процесі" | "Очікує погодження" | "Виконано"
  >("Всі");
  const [searchQuery, setSearchQuery] = useState("");

  // Sub-screens state: Task Detail, Create Task Form, Edit Task Form
  const [selectedTaskRef, setSelectedTaskRef] = useState<{
    caseId: string;
    taskId: string;
  } | null>(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [isEditingTask, setIsEditingTask] = useState(false);

  // Create Task Form state
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    cases[0]?.id || ""
  );
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("2026-11-20");

  // Edit Task Form state
  const [editTaskTitle, setEditTaskTitle] = useState("");
  const [editTaskDueDate, setEditTaskDueDate] = useState("");
  const [editTaskStatus, setEditTaskStatus] = useState<
    "В процесі" | "Очікує погодження" | "Виконано"
  >("В процесі");

  // Collect all tasks across all cases for the user
  const allTasks: EnrichedTask[] = [];
  cases.forEach((c) => {
    c.tasks.forEach((t) => {
      if (role === "client" && t.isInternal) {
        return;
      }
      allTasks.push({
        ...t,
        caseId: c.id,
        caseNumber: c.caseNumber,
        caseTitle: c.title,
      });
    });
  });

  const activeTask: EnrichedTask | null = selectedTaskRef
    ? allTasks.find(
        (t) =>
          t.caseId === selectedTaskRef.caseId &&
          t.id === selectedTaskRef.taskId
      ) ?? null
    : null;

  const handleOpenEditTask = useCallback((task: EnrichedTask) => {
    setEditTaskTitle(task.title);
    setEditTaskDueDate(task.dueDate);
    setEditTaskStatus(task.status);
    setIsEditingTask(true);
  }, []);

  // Sync navigation state with AppHeader
  useEffect(() => {
    let mode: TasksNavState["mode"] = "list";
    if (isCreatingTask) {
      mode = "create";
    } else if (isEditingTask && activeTask) {
      mode = "edit";
    } else if (activeTask) {
      mode = "detail";
    }
    onTasksNavChange?.({
      mode,
      taskTitle: activeTask?.title ?? null,
    });
  }, [isCreatingTask, isEditingTask, activeTask, onTasksNavChange]);

  // Provide back button handler for AppHeader
  useEffect(() => {
    if (activeTasksNavRef) {
      activeTasksNavRef.current = () => {
        if (isEditingTask) {
          setIsEditingTask(false);
          return true;
        }
        if (isCreatingTask) {
          setIsCreatingTask(false);
          return true;
        }
        if (selectedTaskRef) {
          setSelectedTaskRef(null);
          return true;
        }
        return false;
      };
    }
  }, [isEditingTask, isCreatingTask, selectedTaskRef, activeTasksNavRef]);

  // Provide right button handler (+ on list, Edit on task detail)
  useEffect(() => {
    if (!headerActionRef) return;
    if (isCreatingTask || isEditingTask) {
      headerActionRef.current = null;
      return;
    }
    if (activeTask) {
      headerActionRef.current = () => handleOpenEditTask(activeTask);
      return;
    }
    headerActionRef.current = () => {
      setSelectedCaseId(cases[0]?.id || "");
      setNewTaskTitle("");
      setNewTaskDueDate("2026-11-20");
      setIsCreatingTask(true);
    };
  }, [
    headerActionRef,
    isCreatingTask,
    isEditingTask,
    activeTask,
    cases,
    handleOpenEditTask,
  ]);

  const filteredTasks = allTasks.filter((t) => {
    if (statusFilter !== "Всі" && t.status !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchCaseNum = t.caseNumber.toLowerCase().includes(q);
      const matchCaseTitle = t.caseTitle.toLowerCase().includes(q);
      if (!matchTitle && !matchCaseNum && !matchCaseTitle) return false;
    }
    return true;
  });

  const handleCreateTask = () => {
    if (!newTaskTitle.trim()) {
      Alert.alert("Помилка", "Введіть назву завдання");
      return;
    }
    if (!selectedCaseId) {
      Alert.alert("Помилка", "Оберіть справу");
      return;
    }

    proposeTask(
      selectedCaseId,
      newTaskTitle.trim(),
      newTaskDueDate.trim() || undefined
    );
    setIsCreatingTask(false);
    setNewTaskTitle("");
    Alert.alert(
      "Успіх",
      role === "lawyer"
        ? "Завдання успішно додано!"
        : "Завдання надіслано на погодження адвокату!"
    );
  };

  const handleSaveEditTask = () => {
    if (!activeTask) return;
    if (!editTaskTitle.trim()) {
      Alert.alert("Помилка", "Введіть опис завдання");
      return;
    }
    updateTaskInCase(activeTask.caseId, activeTask.id, {
      title: editTaskTitle.trim(),
      dueDate: editTaskDueDate.trim() || activeTask.dueDate,
      status: editTaskStatus,
    });
    setIsEditingTask(false);
    Alert.alert("Оновлено", "Дані завдання успішно збережено!");
  };

  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";

  // 1. FORM SCREEN: CREATE TASK
  if (isCreatingTask) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Card variant="elevated" style={styles.formCard}>
          <VStack space="md">
            <Heading size="md">
              {role === "lawyer" ? "Нове завдання" : "Запропонувати завдання"}
            </Heading>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Оберіть справу:
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <HStack space="xs">
                  {cases.map((c) => {
                    const isSelected = selectedCaseId === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        onPress={() => setSelectedCaseId(c.id)}
                        style={[
                          styles.caseChip,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? "#1E3A8A"
                                : "#DBEAFE"
                              : inputBg,
                            borderColor: isSelected ? "#2563EB" : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="xs"
                          weight={isSelected ? "bold" : "normal"}
                          style={{
                            color: isSelected
                              ? "#2563EB"
                              : isDark
                              ? "#CBD5E1"
                              : "#334155",
                          }}
                        >
                          № {c.caseNumber}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </HStack>
              </ScrollView>
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Опис завдання:
              </Text>
              <TextInput
                placeholder="Опишіть дію або документ..."
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                multiline
                numberOfLines={4}
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                style={[
                  styles.formInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                    minHeight: 90,
                    textAlignVertical: "top",
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Термін виконання (РРРР-ММ-ДД):
              </Text>
              <TextInput
                placeholder="2026-11-20"
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={newTaskDueDate}
                onChangeText={setNewTaskDueDate}
                style={[
                  styles.formInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <HStack space="sm" style={styles.formButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                style={styles.flex1}
                onPress={() => setIsCreatingTask(false)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button
                size="sm"
                action="primary"
                style={styles.flex1}
                onPress={handleCreateTask}
              >
                <ButtonText>Зберегти</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </Card>
      </ScrollView>
    );
  }

  // 2. FORM SCREEN: EDIT TASK
  if (isEditingTask && activeTask) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Card variant="elevated" style={styles.formCard}>
          <VStack space="md">
            <Heading size="md">Редагувати задачу</Heading>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Опис задачі:
              </Text>
              <TextInput
                placeholder="Опис задачі..."
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                multiline
                numberOfLines={4}
                value={editTaskTitle}
                onChangeText={setEditTaskTitle}
                style={[
                  styles.formInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                    minHeight: 90,
                    textAlignVertical: "top",
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Термін виконання (РРРР-ММ-ДД):
              </Text>
              <TextInput
                placeholder="2026-11-20"
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={editTaskDueDate}
                onChangeText={setEditTaskDueDate}
                style={[
                  styles.formInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Статус задачі:
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <HStack space="xs">
                  {(
                    ["В процесі", "Очікує погодження", "Виконано"] as const
                  ).map((st) => {
                    const isSelected = editTaskStatus === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        onPress={() => setEditTaskStatus(st)}
                        style={[
                          styles.filterChip,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? "#1E3A8A"
                                : "#DBEAFE"
                              : inputBg,
                            borderColor: isSelected ? "#2563EB" : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="xs"
                          weight={isSelected ? "bold" : "normal"}
                          style={{
                            color: isSelected
                              ? isDark
                                ? "#93C5FD"
                                : "#1D4ED8"
                              : isDark
                              ? "#CBD5E1"
                              : "#475569",
                          }}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </HStack>
              </ScrollView>
            </VStack>

            <HStack space="sm" style={styles.formButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                style={styles.flex1}
                onPress={() => setIsEditingTask(false)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button
                size="sm"
                action="primary"
                style={styles.flex1}
                onPress={handleSaveEditTask}
              >
                <ButtonText>Зберегти</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </Card>
      </ScrollView>
    );
  }

  // 3. DETAIL SCREEN: TASK DETAILS
  if (activeTask) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <VStack space="md">
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <HStack style={styles.justifyBetween}>
                <HStack space="xs" style={styles.alignCenter}>
                  {activeTask.isInternal && (
                    <LockIcon size={15} color="#868686" />
                  )}
                  <Badge
                    action={
                      activeTask.status === "Виконано"
                        ? "success"
                        : activeTask.status === "Очікує погодження"
                        ? "warning"
                        : "info"
                    }
                  >
                    <BadgeText
                      action={
                        activeTask.status === "Виконано"
                          ? "success"
                          : activeTask.status === "Очікує погодження"
                          ? "warning"
                          : "info"
                      }
                    >
                      {activeTask.status}
                    </BadgeText>
                  </Badge>
                </HStack>

                {activeTask.isInternal && (
                  <Badge action="muted">
                    <BadgeText action="muted">Внутрішня задача</BadgeText>
                  </Badge>
                )}
              </HStack>

              <VStack space="2xs">
                <Text size="2xs" subtle weight="semibold">
                  ЗМІСТ ЗАДАЧІ
                </Text>
                <Heading size="md">{activeTask.title}</Heading>
              </VStack>

              <View
                style={[styles.divider, { backgroundColor: inputBorder }]}
              />

              <VStack space="2xs">
                <Text size="2xs" subtle weight="semibold">
                  ТЕРМІН ВИКОНАННЯ
                </Text>
                <Text size="sm" weight="bold">
                  📅 До {activeTask.dueDate}
                </Text>
              </VStack>

              <View
                style={[styles.divider, { backgroundColor: inputBorder }]}
              />

              <VStack space="xs">
                <Text size="2xs" subtle weight="semibold">
                  ПРИВ&apos;ЯЗКА ДО СПРАВИ
                </Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => onOpenCaseDetail?.(activeTask.caseId)}
                >
                  <Box
                    style={[
                      styles.caseBox,
                      { backgroundColor: isDark ? "#1E293B" : "#EFF6FF" },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight="bold"
                      style={{ color: "#2563EB" }}
                    >
                      Справа № {activeTask.caseNumber}
                    </Text>
                    <Text size="xs" subtle>
                      {activeTask.caseTitle}
                    </Text>
                  </Box>
                </TouchableOpacity>
              </VStack>
            </VStack>
          </Card>

          {/* Quick action buttons below card */}
          <HStack space="sm">
            {activeTask.status === "Очікує погодження" && (
              <Button
                size="sm"
                action="positive"
                style={styles.flex1}
                onPress={() => approveTask(activeTask.caseId, activeTask.id)}
              >
                <ButtonText>Погодити завдання</ButtonText>
              </Button>
            )}

            {activeTask.status !== "Виконано" && (
              <Button
                size="sm"
                variant="outline"
                action="primary"
                style={styles.flex1}
                onPress={() => {
                  updateTaskInCase(activeTask.caseId, activeTask.id, {
                    status: "Виконано",
                  });
                  Alert.alert(
                    "Виконано",
                    "Задачу переведено у статус «Виконано»!"
                  );
                }}
              >
                <ButtonText>Позначити виконаним</ButtonText>
              </Button>
            )}
          </HStack>
        </VStack>
      </ScrollView>
    );
  }

  // 4. LIST SCREEN: TASKS LIST
  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top Bar: Left = Status Dropdown OR Sliding Search Field; Right = Circular Search / X Button */}
      <HStack space="xs" style={styles.topActionsRow}>
        {isSearchOpen ? (
          <HStack
            space="xs"
            style={[
              styles.slidingSearchBar,
              {
                backgroundColor: isDark ? "#1E293B" : "#F1F5F9",
                borderColor: "#2563EB",
              },
            ]}
          >
            <SearchIcon size={16} color={isDark ? "#94A3B8" : "#64748B"} />
            <TextInput
              autoFocus
              placeholder="Пошук завдання чи справи..."
              placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: inputColor }]}
            />
          </HStack>
        ) : (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            style={[
              styles.filterExpandBtn,
              {
                backgroundColor: isDark ? "#1E293B" : "#F1F5F9",
                borderColor: inputBorder,
              },
            ]}
          >
            <HStack space="xs" style={styles.alignCenter}>
              <Text size="sm" weight="bold">
                {statusFilter === "Всі"
                  ? `Всі завдання (${allTasks.length})`
                  : `${statusFilter} (${filteredTasks.length})`}
              </Text>
              {isFilterPanelOpen ? (
                <ChevronUpIcon
                  size={18}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
              ) : (
                <ChevronDownIcon
                  size={18}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
              )}
            </HStack>
          </TouchableOpacity>
        )}

        {/* Right Circular Button: SearchIcon when closed, XIcon when open (resets search & closes field) */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            if (isSearchOpen) {
              setSearchQuery("");
              setIsSearchOpen(false);
            } else {
              setIsSearchOpen(true);
            }
          }}
          style={[
            styles.circleSearchBtn,
            {
              backgroundColor: isSearchOpen
                ? isDark
                  ? "#334155"
                  : "#E2E8F0"
                : isDark
                ? "#1E293B"
                : "#F1F5F9",
              borderColor: inputBorder,
            },
          ]}
        >
          {isSearchOpen ? (
            <XIcon size={18} color={isDark ? "#F8FAFC" : "#0F172A"} />
          ) : (
            <SearchIcon size={18} color={isDark ? "#94A3B8" : "#475569"} />
          )}
        </TouchableOpacity>
      </HStack>

      {/* Expandable Status Filter Panel (Only status chips, search is separate) */}
      {isFilterPanelOpen && (
        <Card variant="elevated" style={styles.filterPanelCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <HStack space="xs">
              {(
                ["Всі", "В процесі", "Очікує погодження", "Виконано"] as const
              ).map((st) => {
                const isActive = statusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setStatusFilter(st)}
                    activeOpacity={0.7}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isActive
                          ? isDark
                            ? "#1E3A8A"
                            : "#DBEAFE"
                          : inputBg,
                        borderColor: isActive ? "#2563EB" : inputBorder,
                      },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight={isActive ? "bold" : "normal"}
                      style={{
                        color: isActive
                          ? isDark
                            ? "#93C5FD"
                            : "#1D4ED8"
                          : isDark
                          ? "#CBD5E1"
                          : "#475569",
                      }}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </HStack>
          </ScrollView>
        </Card>
      )}

      {/* Tasks List */}
      <VStack space="sm" style={styles.taskList}>
        {filteredTasks.length === 0 ? (
          <Card variant="elevated">
            <Text size="sm" subtle style={styles.textCenter}>
              Немає завдань за цими критеріями.
            </Text>
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <TouchableOpacity
              key={task.id}
              activeOpacity={0.7}
              onPress={() =>
                setSelectedTaskRef({ caseId: task.caseId, taskId: task.id })
              }
            >
              <Card variant="elevated" style={styles.taskCard}>
                <VStack space="xs">
                  {/* Header: status and due date */}
                  <HStack style={styles.justifyBetween}>
                    <HStack space="2xs" style={styles.alignCenter}>
                      {task.isInternal && (
                        <LockIcon size={14} color="#868686" />
                      )}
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
                    <Text size="xs" subtle>
                      До: {task.dueDate}
                    </Text>
                  </HStack>

                  {/* Title */}
                  <Text size="sm" weight="semibold" style={styles.taskTitle}>
                    {task.title}
                  </Text>

                  {/* Case link info */}
                  <HStack space="2xs" style={styles.alignCenter}>
                    <Text size="2xs" subtle weight="semibold">
                      Справа:
                    </Text>
                    <Text
                      size="2xs"
                      style={{ color: "#2563EB", fontWeight: "600" }}
                    >
                      № {task.caseNumber} ({task.caseTitle})
                    </Text>
                  </HStack>
                </VStack>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  topActionsRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  filterExpandBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  slidingSearchBar: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  circleSearchBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  filterPanelCard: {
    padding: 12,
    marginBottom: 14,
    borderRadius: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  taskList: {
    marginTop: 4,
  },
  taskCard: {
    padding: 14,
    borderRadius: 12,
  },
  taskTitle: {
    marginTop: 6,
    marginBottom: 2,
  },
  caseChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  formCard: {
    padding: 18,
    borderRadius: 14,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
  },
  formButtons: {
    marginTop: 12,
  },
  detailCard: {
    padding: 18,
    borderRadius: 14,
  },
  divider: {
    height: 1,
    width: "100%",
  },
  caseBox: {
    padding: 12,
    borderRadius: 10,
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
  textCenter: {
    textAlign: "center",
  },
});
