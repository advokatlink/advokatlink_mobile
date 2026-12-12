import { getLocalTodayStr } from "@/components/screens/tasks/task-card-item";
import {
  Chip,
  DatePickerField,
  FormScreenLayout,
  HStack,
  Input,
  Text,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { TaskItem, TaskStatus } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView } from "react-native";

interface EditCaseTaskScreenProps {
  caseId: string;
  task: TaskItem;
  role: "lawyer" | "client" | null;
  onSaved: () => void;
  onDeleted: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditCaseTaskScreen({
  caseId,
  task,
  role,
  onSaved,
  onDeleted,
  submitRef,
}: EditCaseTaskScreenProps) {
  const { updateTaskInCase, deleteTaskInCase } = useAppData();

  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [status, setStatus] = useState<TaskStatus>(task.status);

  const handleSave = useCallback(() => {
    if (!title.trim()) {
      toast.error("Помилка", "Введіть опис задачі.");
      return;
    }
    updateTaskInCase(caseId, task.id, {
      title: title.trim(),
      dueDate: dueDate.trim() || getLocalTodayStr(),
      status,
    });
    onSaved();
    toast.success("Оновлено", "Задачу успішно відредаговано!");
  }, [title, caseId, task.id, dueDate, status, updateTaskInCase, onSaved]);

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
            deleteTaskInCase(caseId, task.id);
            onDeleted();
            toast.success("Видалено", "Задачу видалено.");
          },
        },
      ]
    );
  };

  return (
    <FormScreenLayout
      onDelete={
        (role === "lawyer" && !task.proposedByClient) ||
        (role === "client" && task.status === "Чернетка")
          ? handleDelete
          : undefined
      }
      deleteLabel="Видалити задачу"
    >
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
  );
}
