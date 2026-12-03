import { toast } from "@/context/toast-context";
import {
  Badge,
  BadgeText,
  Box,
  Button,
  ButtonText,
  Card,
  Chip,
  DatePickerField,
  FormScreenLayout,
  Heading,
  Input,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ClockIcon,
  FlameIcon,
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

export type TaskFilter = "Актуальні" | "На сьогодні" | "Виконані" | "Не виконані";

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
    ? isDark ? "#9B9B9B" : "#787774"
    : isOverdue
    ? isDark ? "#FF7369" : "#D44C47"
    : isUrgent
    ? "#D9730D"
    : isDark ? "#529CCA" : "#2383E2";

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
          {/* Header: Left = Lock + Due Date; Right = Remaining text (no parens) + Icon */}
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

          {/* Title */}
          <Text
            size="md"
            weight="semibold"
            numberOfLines={2}
            style={styles.taskTitle}
          >
            {task.title}
          </Text>

          {/* Optional grayish subtitle */}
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

export function TasksScreen({
  onOpenCaseDetail,
  onTasksNavChange,
  activeTasksNavRef,
  headerActionRef,
}: TasksScreenProps) {
  const { cases, proposeTask, approveTask, updateTaskInCase, deleteTaskInCase } = useAppData();
  const { role } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Top filter & search bar state
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TaskFilter>("Актуальні");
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
  const [newTaskDueDate, setNewTaskDueDate] = useState(() => getLocalTodayStr());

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
      setNewTaskDueDate(getLocalTodayStr());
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

  const todayStr = getLocalTodayStr();

  const filteredTasks = allTasks.filter((t) => {
    if (statusFilter === "Актуальні") {
      if (t.status === "Виконано" || t.dueDate < todayStr) return false;
    } else if (statusFilter === "На сьогодні") {
      if (t.dueDate !== todayStr) return false;
    } else if (statusFilter === "Виконані") {
      if (t.status !== "Виконано") return false;
    } else if (statusFilter === "Не виконані") {
      if (t.status === "Виконано") return false;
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
      toast.error("Помилка", "Введіть назву завдання");
      return;
    }
    if (!selectedCaseId) {
      toast.error("Помилка", "Оберіть справу");
      return;
    }

    proposeTask(
      selectedCaseId,
      newTaskTitle.trim(),
      newTaskDueDate.trim() || undefined
    );
    setIsCreatingTask(false);
    setNewTaskTitle("");
    toast.success("Успіх", role === "lawyer"
        ? "Завдання успішно додано!"
        : "Завдання надіслано на погодження адвокату!");
  };

  const handleSaveEditTask = () => {
    if (!activeTask) return;
    if (!editTaskTitle.trim()) {
      toast.error("Помилка", "Введіть опис завдання");
      return;
    }
    updateTaskInCase(activeTask.caseId, activeTask.id, {
      title: editTaskTitle.trim(),
      dueDate: editTaskDueDate.trim() || activeTask.dueDate,
      status: editTaskStatus,
    });
    setIsEditingTask(false);
    toast.success("Оновлено", "Дані завдання успішно збережено!");
  };

  const inputBg = isDark ? "#252525" : "#F7F6F3";
  const inputColor = isDark ? "#E3E3E3" : "#37352F";
  const inputBorder = isDark ? "#3C3C3C" : "#DFDFDC";

  // 1. FORM SCREEN: CREATE TASK
  if (isCreatingTask) {
    return (
      <FormScreenLayout
        submitLabel="Зберегти"
        onCancel={() => setIsCreatingTask(false)}
        onSubmit={handleCreateTask}
      >
        <VStack space="xs">
          <Text size="xs" subtle weight="medium">
            Оберіть справу
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
            <HStack space="xs">
              {cases.map((c) => (
                <Chip
                  key={c.id}
                  label={`№ ${c.caseNumber}`}
                  selected={selectedCaseId === c.id}
                  onPress={() => setSelectedCaseId(c.id)}
                />
              ))}
            </HStack>
          </ScrollView>
        </VStack>

        <Input
          label="Опис завдання"
          placeholder="Опишіть дію або документ..."
          multiline
          numberOfLines={4}
          value={newTaskTitle}
          onChangeText={setNewTaskTitle}
        />

        <DatePickerField
          label="Термін виконання"
          value={newTaskDueDate}
          onChange={setNewTaskDueDate}
        />
      </FormScreenLayout>
    );
  }

  // 2. FORM SCREEN: EDIT TASK
  if (isEditingTask && activeTask) {
    const handleDeleteTask = () => {
      Alert.alert(
        "Видалити задачу?",
        "Задачу буде переміщено в архів (Soft Delete).",
        [
          { text: "Скасувати", style: "cancel" },
          {
            text: "Видалити",
            style: "destructive",
            onPress: () => {
              deleteTaskInCase(activeTask.caseId, activeTask.id);
              setIsEditingTask(false);
              setSelectedTaskRef(null);
              toast.success("Видалено", "Задачу видалено.");
            },
          },
        ]
      );
    };

    return (
      <FormScreenLayout
        submitLabel="Зберегти"
        onCancel={() => setIsEditingTask(false)}
        onSubmit={handleSaveEditTask}
        onDelete={role === "lawyer" ? handleDeleteTask : undefined}
        deleteLabel="Видалити задачу"
      >
        <Input
          label="Опис задачі"
          placeholder="Опис задачі..."
          multiline
          numberOfLines={4}
          value={editTaskTitle}
          onChangeText={setEditTaskTitle}
        />

        <DatePickerField
          label="Термін виконання"
          value={editTaskDueDate}
          onChange={setEditTaskDueDate}
        />

        <VStack space="xs">
          <Text size="xs" subtle weight="medium">
            Статус задачі
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
            <HStack space="xs">
              {(["В процесі", "Очікує погодження", "Виконано"] as const).map((st) => (
                <Chip
                  key={st}
                  label={st}
                  selected={editTaskStatus === st}
                  onPress={() => setEditTaskStatus(st)}
                />
              ))}
            </HStack>
          </ScrollView>
        </VStack>
      </FormScreenLayout>
    );
  }

  // 3. DETAIL SCREEN: TASK DETAILS
  if (activeTask) {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
        <VStack space="md">
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <HStack style={styles.justifyBetween}>
                <HStack space="xs" style={styles.alignCenter}>
                  {activeTask.isInternal && (
                    <LockIcon size={15} color="#9B9A97" />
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
                      { backgroundColor: isDark ? "#202020" : "#E7F3F8" },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight="bold"
                      style={{ color: "#2383E2" }}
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
                  toast.info("Виконано", "Задачу переведено у статус «Виконано»!");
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
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      {/* Top Bar: Left = Status Dropdown OR Sliding Search Field; Right = Circular Search / X Button */}
      <HStack space="xs" style={styles.topActionsRow}>
        {isSearchOpen ? (
          <HStack
            space="xs"
            style={[
              styles.slidingSearchBar,
              {
                backgroundColor: isDark ? "#252525" : "#F7F6F3",
                borderColor: "#2383E2",
              },
            ]}
          >
            <SearchIcon size={16} color={isDark ? "#9B9B9B" : "#787774"} />
            <TextInput
              autoFocus
              placeholder="Пошук завдання чи справи..."
              placeholderTextColor={isDark ? "#6B6B6B" : "#9B9A97"}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: inputColor }]}
            />
          </HStack>
        ) : (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            style={styles.filterExpandBtn}
          >
            <HStack space="xs" style={styles.alignCenter}>
              <Text size="sm" weight="bold">
                {`${statusFilter} (${filteredTasks.length})`}
              </Text>
              {isFilterPanelOpen ? (
                <ChevronUpIcon
                  size={18}
                  color={isDark ? "#9B9B9B" : "#787774"}
                />
              ) : (
                <ChevronDownIcon
                  size={18}
                  color={isDark ? "#9B9B9B" : "#787774"}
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
                ? isDark ? "#2F2F2F" : "#E9E9E7"
                : isDark ? "#252525" : "#F7F6F3",
              borderColor: inputBorder,
            },
          ]}
        >
          {isSearchOpen ? (
            <XIcon size={18} color={isDark ? "#E3E3E3" : "#37352F"} />
          ) : (
            <SearchIcon size={18} color={isDark ? "#9B9B9B" : "#787774"} />
          )}
        </TouchableOpacity>
      </HStack>

      {/* Expandable Status Filter Panel (Only status chips, search is separate) */}
      {isFilterPanelOpen && (
        <View style={styles.filterPanelCard}>
          <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
            <HStack space="xs">
              {(
                [
                  "Актуальні",
                  "На сьогодні",
                  "Виконані",
                  "Не виконані",
                ] as const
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
                          ? isDark ? "#1D282E" : "#E7F3F8"
                          : inputBg,
                        borderColor: isActive ? "#2383E2" : inputBorder,
                      },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight={isActive ? "bold" : "normal"}
                      style={{
                        color: isActive
                          ? isDark ? "#529CCA" : "#2383E2"
                          : isDark ? "#9B9B9B" : "#787774",
                      }}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </HStack>
          </ScrollView>
        </View>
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
            <TaskCardItem
              key={task.id}
              task={task}
              subtitle={`№ ${task.caseNumber} (${task.caseTitle})`}
              isDark={isDark}
              onPress={() =>
                setSelectedTaskRef({ caseId: task.caseId, taskId: task.id })
              }
            />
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
    paddingHorizontal: 2,
    paddingVertical: 6,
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
    marginBottom: 12,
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
    borderRadius: 8,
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
  caseChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  formCard: {
    padding: 18,
    borderRadius: 8,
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
    borderRadius: 8,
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
