import {
  Chip,
  FormScreenLayout,
  HStack,
  Input,
  Text,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseItem } from "@/data/mock-data";
import React, { useState } from "react";

interface EditCaseScreenProps {
  caseItem: CaseItem;
  onSaved: (updated: {
    title: string;
    caseNumber: string;
    status: "В провадженні" | "Зупинено" | "Завершено";
  }) => void;
}

export function EditCaseScreen({ caseItem, onSaved }: EditCaseScreenProps) {
  const { updateCase } = useAppData();

  const [caseNumber, setCaseNumber] = useState(caseItem.caseNumber);
  const [title, setTitle] = useState(caseItem.title);
  const [status, setStatus] = useState<
    "В провадженні" | "Зупинено" | "Завершено"
  >(caseItem.status);

  const handleSave = () => {
    if (!title.trim() || !caseNumber.trim()) {
      toast.error("Помилка", "Заповніть назву та номер справи.");
      return;
    }
    const payload = {
      title: title.trim(),
      caseNumber: caseNumber.trim(),
      status,
    };
    updateCase(caseItem.id, payload);
    onSaved(payload);
    toast.success("Оновлено", "Дані справи успішно змінено!");
  };

  return (
    <FormScreenLayout submitLabel="Зберегти" onSubmit={handleSave}>
      <Input
        label="Номер справи"
        placeholder="Введіть номер"
        value={caseNumber}
        onChangeText={setCaseNumber}
      />

      <Input
        label="Назва справи"
        placeholder="Назва справи"
        multiline
        value={title}
        onChangeText={setTitle}
      />

      <VStack space="xs">
        <Text size="xs" subtle weight="medium">
          Статус провадження
        </Text>
        <HStack space="xs" style={{ flexWrap: "wrap", gap: 6 }}>
          {(["В провадженні", "Зупинено", "Завершено"] as const).map((st) => (
            <Chip
              key={st}
              label={st}
              selected={status === st}
              onPress={() => setStatus(st)}
            />
          ))}
        </HStack>
      </VStack>
    </FormScreenLayout>
  );
}
