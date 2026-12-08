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
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  EnrichedTask,
  getLocalTodayStr,
  TASK_FILTERS,
  TaskCardItem,
  TaskFilter,
} from "./task-card-item";

interface TasksListScreenProps {
  tasks: EnrichedTask[];
  onSelectTask: (ref: { caseId: string; taskId: string }) => void;
}

export function TasksListScreen({
  tasks,
  onSelectTask,
}: TasksListScreenProps) {
  const { isDark, colors } = useBaseTheme();
  const secondaryCircleIconColor = isDark ? "#FFFFFF" : "#191919";

  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TaskFilter>("Актуальні");
  const [searchQuery, setSearchQuery] = useState("");

  const todayStr = getLocalTodayStr();

  const filteredTasks = tasks.filter((t) => {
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

  const inputBg = colors.inputBg;
  const inputColor = colors.text;
  const inputBorder = colors.borderStrong;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <HStack space="xs" style={styles.topActionsRow}>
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
                            ? "#1D282E"
                            : "#E7F3F8"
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
                onSelectTask({ caseId: task.caseId, taskId: task.id })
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 0,
  },
  filterPanelCard: {
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderCurve: "continuous",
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
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  textCenter: {
    textAlign: "center",
  },
});
