import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useState } from "react";

interface EditCaseStateScreenProps {
  caseId: string;
  initialStateText: string;
  onCancel: () => void;
  onSaved: (nextState: string) => void;
}

export function EditCaseStateScreen({
  caseId,
  initialStateText,
  onCancel,
  onSaved,
}: EditCaseStateScreenProps) {
  const { updateCasePublicState } = useAppData();
  const [stateText, setStateText] = useState(initialStateText);

  const handleSave = () => {
    if (!stateText.trim()) return;
    const trimmed = stateText.trim();
    updateCasePublicState(caseId, trimmed);
    onSaved(trimmed);
    toast.success("Успіх", "Стан справи оновлено!");
  };

  return (
    <FormScreenLayout
      submitLabel="Зберегти"
      onCancel={onCancel}
      onSubmit={handleSave}
    >
      <Input
        label="Стан справи"
        placeholder="Опишіть поточний стан справи..."
        multiline
        numberOfLines={4}
        value={stateText}
        onChangeText={setStateText}
      />
    </FormScreenLayout>
  );
}
