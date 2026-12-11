import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useCallback, useEffect, useState } from "react";

interface AddCaseNoteScreenProps {
  caseId: string;
  onSuccess: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function AddCaseNoteScreen({
  caseId,
  onSuccess,
  submitRef,
}: AddCaseNoteScreenProps) {
  const { addNoteToCase } = useAppData();
  const [noteText, setNoteText] = useState("");

  const handleSubmit = useCallback(() => {
    if (!noteText.trim()) return;
    addNoteToCase(caseId, noteText.trim());
    onSuccess();
    toast.success("Збережено", "Особисту нотатку додано до справи!");
  }, [noteText, caseId, addNoteToCase, onSuccess]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSubmit;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSubmit]);

  return (
    <FormScreenLayout subtitle="Видно тільки вам (приховано від клієнта).">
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
