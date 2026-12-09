import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useState } from "react";

interface EditCaseNoteScreenProps {
  caseId: string;
  note: { id: string; text: string };
  onDone: () => void;
}

export function EditCaseNoteScreen({
  caseId,
  note,
  onDone,
}: EditCaseNoteScreenProps) {
  const { updateNoteInCase } = useAppData();
  const [text, setText] = useState(note.text);

  const handleSave = () => {
    if (!text.trim()) return;
    updateNoteInCase(caseId, note.id, text.trim());
    onDone();
    toast.success("Оновлено", "Нотатку успішно відредаговано!");
  };

  return (
    <FormScreenLayout submitLabel="Зберегти" onSubmit={handleSave}>
      <Input
        label="Текст нотатки"
        placeholder="Текст нотатки..."
        multiline
        numberOfLines={4}
        value={text}
        onChangeText={setText}
      />
    </FormScreenLayout>
  );
}
