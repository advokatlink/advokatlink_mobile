import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useCallback, useEffect, useState } from "react";

interface EditCaseNoteScreenProps {
  caseId: string;
  note: { id: string; text: string };
  onDone: () => void;
  onDelete?: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditCaseNoteScreen({
  caseId,
  note,
  onDone,
  onDelete,
  submitRef,
}: EditCaseNoteScreenProps) {
  const { updateNoteInCase } = useAppData();
  const [text, setText] = useState(note.text);

  const handleSave = useCallback(() => {
    if (!text.trim()) return;
    updateNoteInCase(caseId, note.id, text.trim());
    onDone();
    toast.success("Оновлено", "Нотатку успішно відредаговано!");
  }, [text, caseId, note.id, updateNoteInCase, onDone]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSave;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSave]);

  return (
    <FormScreenLayout onDelete={onDelete} deleteLabel="Видалити нотатку">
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
