import {
  DatePickerField,
  FormScreenLayout,
  Input,
  PickerSheet,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChevronDownIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { getLocalTodayStr } from "./task-card-item";

const NO_CASE_KEY = "__no_case__";

interface CasePickerOption {
  id: string;
  caseNumber: string;
  title: string;
}

interface CreateTaskScreenProps {
  role: "lawyer" | "client" | null;
  onSuccess: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function CreateTaskScreen({
  onSuccess,
  submitRef,
}: CreateTaskScreenProps) {
  const { cases, proposeTask } = useAppData();
  const { colors } = useBaseTheme();

  const [selectedCaseId, setSelectedCaseId] = useState<string>("");
  const [isCasePickerOpen, setIsCasePickerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

  const casePickerItems = useMemo<CasePickerOption[]>(
    () => [
      { id: NO_CASE_KEY, caseNumber: "", title: "Без справи" },
      ...cases.map((c) => ({
        id: c.id,
        caseNumber: c.caseNumber,
        title: c.title,
      })),
    ],
    [cases]
  );

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId) ?? null,
    [cases, selectedCaseId]
  );

  const handleSubmit = useCallback(() => {
    if (!title.trim()) {
      toast.error("Помилка", "Введіть назву завдання");
      return;
    }

    proposeTask(selectedCaseId, title.trim(), dueDate.trim() || undefined);
    onSuccess();
    toast.success("Успіх", "Завдання успішно додано!");
  }, [title, selectedCaseId, dueDate, proposeTask, onSuccess]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSubmit;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSubmit]);

  return (
    <>
      <FormScreenLayout>
        <VStack space="xs">
          <Text size="xs" weight="bold" style={{ color: colors.text }}>
            Справа
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsCasePickerOpen(true)}
            style={[
              styles.casePickerTrigger,
              { backgroundColor: colors.inputBg },
            ]}
          >
            <Text
              size="md"
              numberOfLines={1}
              style={{
                flex: 1,
                color: selectedCase ? colors.text : colors.textSecondary,
              }}
            >
              {selectedCase
                ? `№ ${selectedCase.caseNumber} — ${selectedCase.title}`
                : "Без справи"}
            </Text>
            <ChevronDownIcon size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </VStack>

        <Input
          label="Опис завдання"
          placeholder="Опишіть дію або документ..."
          multiline
          numberOfLines={4}
          value={title}
          onChangeText={setTitle}
        />

        <DatePickerField
          label="Термін виконання"
          value={dueDate}
          onChange={setDueDate}
        />
      </FormScreenLayout>

      <PickerSheet
        visible={isCasePickerOpen}
        title="Вибір справи"
        items={casePickerItems}
        keyExtractor={(item) => item.id}
        selectedIds={[selectedCaseId || NO_CASE_KEY]}
        onClose={() => setIsCasePickerOpen(false)}
        onConfirm={(ids) => {
          const picked = ids[0] ?? NO_CASE_KEY;
          setSelectedCaseId(picked === NO_CASE_KEY ? "" : picked);
        }}
        renderItem={(item, isSelected) => (
          <View style={styles.pickerItemCol}>
            {Boolean(item.caseNumber) && (
              <Text size="xs" subtle numberOfLines={1}>
                № {item.caseNumber}
              </Text>
            )}
            <Text
              size="md"
              weight={isSelected ? "semibold" : "medium"}
              numberOfLines={2}
            >
              {item.title}
            </Text>
          </View>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  casePickerTrigger: {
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
  pickerItemCol: {
    gap: 2,
  },
});
