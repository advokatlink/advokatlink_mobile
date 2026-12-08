import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useState } from "react";
import { Alert } from "react-native";

interface EditCaseNoteScreenProps {
  caseId: string;
  note: { id: string; text: string };
  role: "lawyer" | "client" | null;
  onCancel: () => void;
  onDone: () => void;
}

export function EditCaseNoteScreen({
  caseId,
  note,
  role,
  onCancel,
  onDone,
}: EditCaseNoteScreenProps) {
  const { updateNoteInCase, deleteNoteInCase } = useAppData();
  const [text, setText] = useState(note.text);

  const handleSave = () => {
    if (!text.trim()) return;
    updateNoteInCase(caseId, note.id, text.trim());
    onDone();
    toast.success("Оновлено", "Нотатку успішно відредаговано!");
  };

  const handleDelete = () => {
    Alert.alert("Видалити нотатку?", "Нотатку буде приховано (Soft Delete).", [
      { text: "Скасувати", style: "cancel" },
      {
        text: "Видалити",
        style: "destructive",
        onPress: () => {
          deleteNoteInCase(caseId, note.id);
          onDone();
          toast.success("Видалено", "Нотатку видалено.");
        },
      },
    ]);
  };

  return (
    <FormScreenLayout
      submitLabel="Зберегти"
      onCancel={onCancel}
      onSubmit={handleSave}
      onDelete={role === "lawyer" ? handleDelete : undefined}
      deleteLabel="Видалити нотатку"
    >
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
