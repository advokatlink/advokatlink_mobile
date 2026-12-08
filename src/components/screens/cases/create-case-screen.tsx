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
import React, { useState } from "react";
import { StyleSheet, TouchableOpacity } from "react-native";

type CaseCategory =
  | "Цивільна"
  | "Господарська"
  | "Кримінальна"
  | "Адміністративна";

const CASE_CATEGORIES: readonly CaseCategory[] = [
  "Цивільна",
  "Господарська",
  "Кримінальна",
  "Адміністративна",
];

interface CreateCaseScreenProps {
  onSuccess: () => void;
}

export function CreateCaseScreen({ onSuccess }: CreateCaseScreenProps) {
  const { clients, addCase } = useAppData();
  const { colors } = useBaseTheme();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [caseNumber, setCaseNumber] = useState("");
  const [title, setTitle] = useState("");
  const [clientIds, setClientIds] = useState<string[]>([]);
  const [isClientPickerOpen, setIsClientPickerOpen] = useState(false);
  const [caseTypes, setCaseTypes] = useState<CaseCategory[]>(["Цивільна"]);

  const selectedClients = clients.filter((c) => clientIds.includes(c.id));

  const toggleCaseType = (type: CaseCategory) => {
    setCaseTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    if (
      !caseNumber.trim() ||
      !title.trim() ||
      selectedClients.length === 0 ||
      caseTypes.length === 0
    ) {
      toast.error(
        "Помилка",
        "Будь ласка, заповніть номер справи, назву, категорію та оберіть клієнта."
      );
      return;
    }
    const primaryClient = selectedClients[0];
    setIsSubmitting(true);
    try {
      addCase({
        caseNumber: caseNumber.trim(),
        title: title.trim(),
        caseType: caseTypes[0],
        clientId: primaryClient.id,
        clientName: selectedClients.map((c) => c.name).join(", "),
        clientPhone: primaryClient.phone,
        clientEmail: primaryClient.email,
      });
      onSuccess();
      toast.success("Створено", "Нову справу успішно додано!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <FormScreenLayout
        submitLabel="Створити"
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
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
          value={title}
          onChangeText={setTitle}
        />

        <VStack space="xs">
          <Text size="xs" weight="bold" style={{ color: colors.text }}>
            Клієнт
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
              numberOfLines={1}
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
                : "Оберіть клієнта"}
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
              const isSelected = caseTypes.includes(type);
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
                  onPress={() => toggleCaseType(type)}
                />
              );
            })}
          </HStack>
        </VStack>
      </FormScreenLayout>

      <ClientPickerSheet
        visible={isClientPickerOpen}
        clients={clients.map((c) => ({ id: c.id, name: c.name }))}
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
    minHeight: 46,
  },
  chipsWrap: {
    flexWrap: "wrap",
    gap: 8,
  },
});
