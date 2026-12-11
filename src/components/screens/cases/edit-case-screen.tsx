import {
  Chip,
  ClientPickerSheet,
  FormScreenLayout,
  HStack,
  Input,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseItem, CaseStatus } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, TouchableOpacity } from "react-native";

const CASE_CATEGORIES: readonly CaseItem["caseType"][] = [
  "Цивільна",
  "Господарська",
  "Кримінальна",
  "Адміністративна",
];

interface EditCaseScreenProps {
  caseItem: CaseItem;
  onSaved: (updated: Partial<CaseItem>) => void;
  onDelete?: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditCaseScreen({
  caseItem,
  onSaved,
  onDelete,
  submitRef,
}: EditCaseScreenProps) {
  const { clients, updateCase } = useAppData();
  const { colors } = useBaseTheme();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [caseNumber, setCaseNumber] = useState(caseItem.caseNumber);
  const [title, setTitle] = useState(caseItem.title);
  const [caseType, setCaseType] = useState<CaseItem["caseType"]>(
    caseItem.caseType
  );
  const [status, setStatus] = useState<CaseStatus>(caseItem.status);
  const [clientIds, setClientIds] = useState<string[]>(
    caseItem.clientIds.length > 0 ? caseItem.clientIds : [caseItem.clientId]
  );
  const [isClientPickerOpen, setIsClientPickerOpen] = useState(false);

  const selectedClients = clients.filter((c) => clientIds.includes(c.id));

  const handleSave = useCallback(async () => {
    if (isSubmitting) return;
    if (!title.trim() || !caseNumber.trim()) {
      toast.error("Помилка", "Заповніть назву та номер справи.");
      return;
    }
    if (clientIds.length === 0) {
      toast.error("Помилка", "Оберіть хоча б одного клієнта.");
      return;
    }

    const resolvedClients =
      selectedClients.length > 0
        ? selectedClients.map((c) => ({
            id: c.id,
            name: c.name,
            phone: c.phone,
            email: c.email,
            avatarColorIndex: c.avatarColorIndex,
          }))
        : caseItem.clients;

    const primaryClient = resolvedClients[0];
    const payload: Partial<CaseItem> = {
      title: title.trim(),
      caseNumber: caseNumber.trim(),
      caseType,
      status,
      clientIds: resolvedClients.map((c) => c.id),
      clients: resolvedClients,
      clientId: primaryClient?.id ?? caseItem.clientId,
      clientName:
        resolvedClients.map((c) => c.name).join(", ") || caseItem.clientName,
      clientPhone: primaryClient?.phone ?? caseItem.clientPhone,
      clientEmail: primaryClient?.email ?? caseItem.clientEmail,
    };

    setIsSubmitting(true);
    try {
      const saved = await updateCase(caseItem.id, payload);
      if (saved) {
        onSaved(payload);
        toast.success("Оновлено", "Дані справи успішно змінено!");
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    title,
    caseNumber,
    clientIds.length,
    selectedClients,
    caseItem.clients,
    caseItem.clientId,
    caseItem.clientName,
    caseItem.clientPhone,
    caseItem.clientEmail,
    caseItem.id,
    caseType,
    status,
    updateCase,
    onSaved,
  ]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = () => {
      void handleSave();
    };
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSave]);

  return (
    <>
      <FormScreenLayout
        isSubmitting={isSubmitting}
        onDelete={onDelete}
        deleteLabel="Видалити справу"
      >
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
          <Text size="xs" weight="bold" style={{ color: colors.text }}>
            Клієнти
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsClientPickerOpen(true)}
            style={[
              styles.clientPickerTrigger,
              { backgroundColor: colors.inputBg },
            ]}
          >
            <Text
              size="md"
              numberOfLines={2}
              style={{
                flex: 1,
                color:
                  selectedClients.length > 0
                    ? colors.text
                    : colors.textTertiary,
              }}
            >
              {selectedClients.length > 0
                ? selectedClients.map((c) => c.name).join(", ")
                : caseItem.clientName || "Оберіть клієнта або клієнтів"}
            </Text>
            <ChevronDownIcon size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </VStack>

        <VStack space="xs">
          <Text size="xs" weight="bold" style={{ color: colors.text }}>
            Категорія справи
          </Text>
          <HStack space="xs" style={styles.chipsWrap}>
            {CASE_CATEGORIES.map((type) => {
              const isSelected = caseType === type;
              return (
                <Chip
                  key={type}
                  label={type}
                  selected={isSelected}
                  rightIcon={
                    isSelected ? (
                      <CheckIcon size={14} color={colors.textInverse} />
                    ) : undefined
                  }
                  onPress={() => setCaseType(type)}
                />
              );
            })}
          </HStack>
        </VStack>

        <VStack space="xs">
          <Text size="xs" weight="bold" style={{ color: colors.text }}>
            Статус справи
          </Text>
          <HStack space="xs" style={styles.chipsWrap}>
            {(["Відкрита", "Закрита"] as const).map((st) => (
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

      <ClientPickerSheet
        visible={isClientPickerOpen}
        title="Вибір клієнтів"
        clients={clients.map((c) => ({
          id: c.id,
          name: c.name,
          avatarColorIndex: c.avatarColorIndex,
        }))}
        selectedIds={clientIds}
        onClose={() => setIsClientPickerOpen(false)}
        onConfirm={setClientIds}
      />
    </>
  );
}

const styles = StyleSheet.create({
  clientPickerTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderWidth: 0,
    borderRadius: 16,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 46,
  },
  chipsWrap: {
    flexWrap: "wrap",
    gap: 8,
  },
});
