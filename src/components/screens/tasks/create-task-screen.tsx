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
import React, { useState } from "react";
import { ScrollView } from "react-native";
import { getLocalTodayStr } from "./task-card-item";

interface CreateTaskScreenProps {
  role: "lawyer" | "client" | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export function CreateTaskScreen({
  role,
  onCancel,
  onSuccess,
}: CreateTaskScreenProps) {
  const { cases, proposeTask } = useAppData();

  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    cases[0]?.id || ""
  );
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error("Помилка", "Введіть назву завдання");
      return;
    }
    if (!selectedCaseId) {
      toast.error("Помилка", "Оберіть справу");
      return;
    }

    proposeTask(selectedCaseId, title.trim(), dueDate.trim() || undefined);
    onSuccess();
    toast.success(
      "Успіх",
      role === "lawyer"
        ? "Завдання успішно додано!"
        : "Завдання надіслано на погодження адвокату!"
    );
  };

  return (
    <FormScreenLayout
      submitLabel="Зберегти"
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <VStack space="xs">
        <Text size="xs" subtle weight="medium">
          Оберіть справу
        </Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
        >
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
        value={title}
        onChangeText={setTitle}
      />

      <DatePickerField
        label="Термін виконання"
        value={dueDate}
        onChange={setDueDate}
      />
    </FormScreenLayout>
  );
}
