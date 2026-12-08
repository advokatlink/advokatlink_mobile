import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useState } from "react";

interface AddCaseNoteScreenProps {
  caseId: string;
  onCancel: () => void;
  onSuccess: () => void;
}

export function AddCaseNoteScreen({
  caseId,
  onCancel,
  onSuccess,
}: AddCaseNoteScreenProps) {
  const { addNoteToCase } = useAppData();
  const [noteText, setNoteText] = useState("");

  const handleSubmit = () => {
    if (!noteText.trim()) return;
    addNoteToCase(caseId, noteText.trim());
    onSuccess();
    toast.success("Збережено", "Особисту нотатку додано до справи!");
  };

  return (
    <FormScreenLayout
      subtitle="Видно тільки вам (приховано від клієнта)."
      submitLabel="Додати"
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <Input
        label="Текст нотатки"
        placeholder="Введіть текст нотатки..."
        multiline
        numberOfLines={4}
        value={noteText}
        onChangeText={setNoteText}
      />
    </FormScreenLayout>
  );
}
