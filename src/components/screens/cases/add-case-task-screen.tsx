import { getLocalTodayStr } from "@/components/screens/tasks/task-card-item";
import { DatePickerField, FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useCallback, useEffect, useState } from "react";

interface AddCaseTaskScreenProps {
  caseId: string;
  role: "lawyer" | "client" | null;
  onSuccess: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function AddCaseTaskScreen({
  caseId,
  role,
  onSuccess,
  submitRef,
}: AddCaseTaskScreenProps) {
  const { proposeTask } = useAppData();

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

  const handleSubmit = useCallback(() => {
    if (!title.trim()) {
      toast.error("Помилка", "Введіть опис задачі.");
      return;
    }
    proposeTask(caseId, title.trim(), dueDate.trim() || undefined);
    onSuccess();
    toast.success("Збережено", "Задачу додано до справи!");
  }, [title, caseId, dueDate, proposeTask, onSuccess]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSubmit;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSubmit]);

  return (
    <FormScreenLayout>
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
