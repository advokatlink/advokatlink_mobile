import {
  Chip,
  DatePickerField,
  FormScreenLayout,
  HStack,
  Input,
  PickerSheet,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChevronDownIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { TaskStatus } from "@/data/mock-data";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { EnrichedTask } from "./task-card-item";

const NO_CASE_KEY = "__no_case__";

interface CasePickerOption {
  id: string;
  caseNumber: string;
  title: string;
}

interface EditTaskScreenProps {
  task: EnrichedTask;
  role: "lawyer" | "client" | null;
  onSaved: () => void;
  onDeleted: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditTaskScreen({
  task,
  role,
  onSaved,
  onDeleted,
  submitRef,
}: EditTaskScreenProps) {
  const { cases, updateTaskInCase, deleteTaskInCase } = useAppData();
  const { colors } = useBaseTheme();

  const [selectedCaseId, setSelectedCaseId] = useState<string>(task.caseId);
  const [isCasePickerOpen, setIsCasePickerOpen] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [status, setStatus] = useState<TaskStatus>(task.status);

  const casePickerItems = useMemo<CasePickerOption[]>(() => {
    const items: CasePickerOption[] = [
      { id: NO_CASE_KEY, caseNumber: "", title: "Без справи" },
      ...cases.map((c) => ({
        id: c.id,
        caseNumber: c.caseNumber,
        title: c.title,
      })),
    ];
    if (task.caseId && !cases.some((c) => c.id === task.caseId)) {
      items.push({
        id: task.caseId,
        caseNumber: task.caseNumber,
        title: task.caseTitle,
      });
    }
    return items;
  }, [cases, task.caseId, task.caseNumber, task.caseTitle]);

  const selectedCase = useMemo(
    () =>
      casePickerItems.find(
        (item) => item.id !== NO_CASE_KEY && item.id === selectedCaseId
      ) ?? null,
    [casePickerItems, selectedCaseId]
  );

  const handleSave = useCallback(() => {
    if (!title.trim()) {
      toast.error("Помилка", "Введіть опис завдання");
      return;
    }
    updateTaskInCase(task.caseId, task.id, {
      title: title.trim(),
      dueDate: dueDate.trim() || task.dueDate,
      status,
      caseId: selectedCaseId,
    });
    onSaved();
    toast.success("Оновлено", "Дані завдання успішно збережено!");
  }, [
    title,
    dueDate,
    status,
    selectedCaseId,
    task.caseId,
    task.id,
    task.dueDate,
    updateTaskInCase,
    onSaved,
  ]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSave;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSave]);

  const handleDelete = () => {
    Alert.alert(
      "Видалити задачу?",
      "Задачу буде переміщено в архів (Soft Delete).",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            deleteTaskInCase(task.caseId, task.id);
            onDeleted();
            toast.success("Видалено", "Задачу видалено.");
          },
        },
      ]
    );
  };

  return (
    <>
      <FormScreenLayout
        onDelete={
          (role === "lawyer" && !task.proposedByClient) ||
          (role === "client" && task.status === "Чернетка")
            ? handleDelete
            : undefined
        }
        deleteLabel="Видалити задачу"
      >
        <VStack space="xs">
          <Text size="xs" weight="bold" style={{ color: colors.text }}>
            Справа
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsCasePickerOpen(true)}
            style={[
              styles.casePickerTrigger,
              { backgroundColor: colors.inputBg },
            ]}
          >
            <Text
              size="md"
              numberOfLines={1}
              style={{
                flex: 1,
                color: selectedCase ? colors.text : colors.textSecondary,
              }}
            >
              {selectedCase
                ? `№ ${selectedCase.caseNumber} — ${selectedCase.title}`
                : "Без справи"}
            </Text>
            <ChevronDownIcon size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </VStack>

        <Input
          label="Опис задачі"
          placeholder="Опис задачі..."
          multiline
          numberOfLines={4}
          value={title}
          onChangeText={setTitle}
        />

        <DatePickerField
          label="Термін виконання"
          value={dueDate}
          onChange={setDueDate}
        />

        {role === "lawyer" && (
          <VStack space="xs">
            <Text size="xs" subtle weight="medium">
              Статус задачі
            </Text>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <HStack space="xs">
                {(
                  ["На розгляді", "Активна", "Виконано", "Відхилена"] as const
                ).map((st) => (
                  <Chip
                    key={st}
                    label={st}
                    selected={status === st}
                    onPress={() => setStatus(st)}
                  />
                ))}
              </HStack>
            </ScrollView>
          </VStack>
        )}
      </FormScreenLayout>

      <PickerSheet
        visible={isCasePickerOpen}
        title="Вибір справи"
        items={casePickerItems}
        keyExtractor={(item) => item.id}
        selectedIds={[selectedCaseId || NO_CASE_KEY]}
        onClose={() => setIsCasePickerOpen(false)}
        onConfirm={(ids) => {
          const picked = ids[0] ?? NO_CASE_KEY;
          setSelectedCaseId(picked === NO_CASE_KEY ? "" : picked);
        }}
        renderItem={(item, isSelected) => (
          <View style={styles.pickerItemCol}>
            {Boolean(item.caseNumber) && (
              <Text size="xs" subtle numberOfLines={1}>
                № {item.caseNumber}
              </Text>
            )}
            <Text
              size="md"
              weight={isSelected ? "semibold" : "medium"}
              numberOfLines={2}
            >
              {item.title}
            </Text>
          </View>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  casePickerTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderWidth: 0,
    borderRadius: 16,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 46,
  },
  pickerItemCol: {
    gap: 2,
  },
});
