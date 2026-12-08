import { getLocalTodayStr } from "@/components/screens/tasks/task-card-item";
import { DatePickerField, FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useState } from "react";

interface AddCaseTaskScreenProps {
  caseId: string;
  role: "lawyer" | "client" | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export function AddCaseTaskScreen({
  caseId,
  role,
  onCancel,
  onSuccess,
}: AddCaseTaskScreenProps) {
  const { proposeTask } = useAppData();

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error("Помилка", "Введіть опис задачі.");
      return;
    }
    proposeTask(caseId, title.trim(), dueDate.trim() || undefined);
    onSuccess();
    toast.success(
      "Збережено",
      role === "lawyer"
        ? "Задачу додано до справи!"
        : "Вашу задачу надіслано адвокату на розгляд!"
    );
  };

  return (
    <FormScreenLayout
      submitLabel="Зберегти"
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <Input
        label="Опис задачі"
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
