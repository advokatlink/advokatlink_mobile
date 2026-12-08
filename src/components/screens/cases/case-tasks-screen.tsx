import {
  getLocalTodayStr,
  TASK_FILTERS,
  TaskCardItem,
  TaskFilter,
} from "@/components/screens/tasks/task-card-item";
import {
  Card,
  HStack,
  SecondaryCircleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  SearchIcon,
  XIcon,
} from "@/components/ui/icons";
import { TaskItem } from "@/data/mock-data";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface CaseTasksScreenProps {
  tasks: TaskItem[];
  role: "lawyer" | "client" | null;
  onSelectTask: (taskId: string) => void;
}

export function CaseTasksScreen({
  tasks,
  role,
  onSelectTask,
}: CaseTasksScreenProps) {
  const { isDark, colors } = useBaseTheme();
  const secondaryCircleIconColor = isDark ? "#FFFFFF" : "#191919";

  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("Актуальні");
  const [searchQuery, setSearchQuery] = useState("");

  const todayStr = getLocalTodayStr();
  const visibleTasks = tasks
    .filter((t) => (role === "client" ? !t.isInternal : true))
    .filter((t) => {
      if (taskFilter === "Актуальні") {
        if (t.status === "Виконано" || t.dueDate < todayStr) return false;
      } else if (taskFilter === "На сьогодні") {
        if (t.dueDate !== todayStr) return false;
      } else if (taskFilter === "Виконані") {
        if (t.status !== "Виконано") return false;
      } else if (taskFilter === "Не виконані") {
        if (t.status === "Виконано") return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!t.title.toLowerCase().includes(q)) return false;
      }
      return true;
    });

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <HStack space="xs" style={[styles.justifyBetween, { marginBottom: 12 }]}>
        {isSearchOpen ? (
          <HStack
            space="xs"
            style={[
              styles.slidingSearchBar,
              { backgroundColor: colors.inputBg },
            ]}
          >
            <SearchIcon size={16} color={isDark ? "#9B9B9B" : "#787774"} />
            <TextInput
              autoFocus
              placeholder="Пошук завдання..."
              placeholderTextColor={isDark ? "#6B6B6B" : "#9B9A97"}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: colors.text }]}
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
                {`${taskFilter} (${visibleTasks.length})`}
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

        <SecondaryCircleButton
          size="md"
          onPress={() => {
            if (isSearchOpen) {
              setSearchQuery("");
              setIsSearchOpen(false);
            } else {
              setIsSearchOpen(true);
            }
          }}
          icon={
            isSearchOpen ? (
              <XIcon size={16} color={secondaryCircleIconColor} />
            ) : (
              <SearchIcon size={16} color={secondaryCircleIconColor} />
            )
          }
        />
      </HStack>

      {isFilterPanelOpen && (
        <View style={styles.filterPanelCard}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            <HStack space="xs">
              {TASK_FILTERS.map((st) => {
                const isActive = taskFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setTaskFilter(st)}
                    activeOpacity={0.7}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isActive
                          ? isDark
                            ? "#1D282E"
                            : "#E7F3F8"
                          : colors.inputBg,
                        borderColor: isActive ? "#2383E2" : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight={isActive ? "bold" : "normal"}
                      style={{
                        color: isActive
                          ? isDark
                            ? "#529CCA"
                            : "#2383E2"
                          : isDark
                          ? "#9B9B9B"
                          : "#787774",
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

      <VStack space="sm">
        {visibleTasks.length === 0 ? (
          <Card variant="elevated">
            <Text size="sm" subtle style={{ textAlign: "center" }}>
              Немає завдань за цими критеріями.
            </Text>
          </Card>
        ) : (
          visibleTasks.map((task) => (
            <TaskCardItem
              key={task.id}
              task={task}
              isDark={isDark}
              onPress={() => onSelectTask(task.id)}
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
    paddingBottom: 40,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  slidingSearchBar: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  filterExpandBtn: {
    paddingHorizontal: 2,
    paddingVertical: 6,
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  filterPanelCard: {
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 1,
  },
});
