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
import { TaskItem } from "@/data/mock-data";
import React, { useState } from "react";
import { Alert, ScrollView } from "react-native";

interface EditCaseTaskScreenProps {
  caseId: string;
  task: TaskItem;
  role: "lawyer" | "client" | null;
  onCancel: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

export function EditCaseTaskScreen({
  caseId,
  task,
  role,
  onCancel,
  onSaved,
  onDeleted,
}: EditCaseTaskScreenProps) {
  const { updateTaskInCase, deleteTaskInCase } = useAppData();

  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [status, setStatus] = useState<
    "В процесі" | "Очікує погодження" | "Виконано"
  >(task.status);

  const handleSave = () => {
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
  };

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
      submitLabel="Зберегти"
      onCancel={onCancel}
      onSubmit={handleSave}
      onDelete={role === "lawyer" ? handleDelete : undefined}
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
            {(["В процесі", "Очікує погодження", "Виконано"] as const).map(
              (st) => (
                <Chip
                  key={st}
                  label={st}
                  selected={status === st}
                  onPress={() => setStatus(st)}
                />
              )
            )}
          </HStack>
        </ScrollView>
      </VStack>
    </FormScreenLayout>
  );
}
