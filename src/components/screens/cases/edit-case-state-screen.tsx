import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useCallback, useEffect, useState } from "react";

interface EditCaseStateScreenProps {
  caseId: string;
  initialStateText?: string;
  onSaved: (nextState: string) => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditCaseStateScreen({
  caseId,
  onSaved,
  submitRef,
}: EditCaseStateScreenProps) {
  const { updateCasePublicState } = useAppData();
  const [stateText, setStateText] = useState("");

  const handleSave = useCallback(() => {
    if (!stateText.trim()) return;
    const trimmed = stateText.trim();
    updateCasePublicState(caseId, trimmed);
    onSaved(trimmed);
    toast.success("Успіх", "Стан справи оновлено!");
  }, [stateText, caseId, updateCasePublicState, onSaved]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSave;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSave]);

  return (
    <FormScreenLayout>
      <Input
        label="Новий стан справи"
        placeholder="Опишіть новий стан справи..."
        multiline
        numberOfLines={4}
        value={stateText}
        onChangeText={setStateText}
      />
    </FormScreenLayout>
  );
}
