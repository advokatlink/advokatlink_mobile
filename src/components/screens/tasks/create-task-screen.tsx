import {
  ButtonIcon,
  ButtonText,
  Card,
  DatePickerField,
  FormScreenLayout,
  Heading,
  HStack,
  Input,
  PickerSheet,
  PrimaryButton,
  SecondaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { CalendarIcon, ChevronDownIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { FileEdit, Scroll, Send } from "lucide-react-native";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { formatTaskDueDate, getLocalTodayStr } from "./task-card-item";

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
  backRef?: React.MutableRefObject<(() => boolean) | null>;
  onStepChange?: (step: 1 | 2) => void;
}

export function CreateTaskScreen({
  role,
  onSuccess,
  submitRef,
  backRef,
  onStepChange,
}: CreateTaskScreenProps) {
  const { cases, proposeTask } = useAppData();
  const { colors } = useBaseTheme();

  const [step, setStep] = useState<1 | 2>(1);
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

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    if (!backRef) return;
    backRef.current = () => {
      if (step === 2) {
        setStep(1);
        return true;
      }
      return false;
    };
    return () => {
      backRef.current = null;
    };
  }, [backRef, step]);

  const handleSubmit = useCallback(() => {
    if (!title.trim()) {
      toast.error("Помилка", "Введіть назву завдання");
      return;
    }

    if (role === "client") {
      setStep(2);
      return;
    }

    proposeTask(
      selectedCaseId,
      title.trim(),
      dueDate.trim() || undefined,
      "Активна"
    );
    onSuccess();
    toast.success("Успіх", "Завдання успішно додано!");
  }, [role, title, selectedCaseId, dueDate, proposeTask, onSuccess]);

  const handleSaveAsDraft = () => {
    proposeTask(
      selectedCaseId,
      title.trim(),
      dueDate.trim() || undefined,
      "Чернетка"
    );
    onSuccess();
    toast.info("Чернетка", "Завдання збережено як чернетку.");
  };

  const handleSendToLawyer = () => {
    proposeTask(
      selectedCaseId,
      title.trim(),
      dueDate.trim() || undefined,
      "На розгляді"
    );
    onSuccess();
    toast.success("Відправлено", "Завдання відправлено адвокату на розгляд!");
  };

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = step === 1 ? handleSubmit : null;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSubmit, step]);

  if (role === "client" && step === 2) {
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.step2Container}
      >
        <VStack space="xs" style={styles.step2Header}>
          <Text size="xs" weight="semibold" style={{ color: colors.accent }}>
            Крок 2 з 2
          </Text>
          <Heading size="lg">Як зберегти завдання?</Heading>
          <Text size="sm" subtle style={styles.step2Subtitle}>
            Ви можете зберегти завдання як чернетку, щоб повернутися до нього
            пізніше, або одразу відправити адвокату на розгляд.
          </Text>
        </VStack>

        <Card variant="elevated" style={styles.previewCard}>
          <VStack space="sm">
            <Text size="md" weight="semibold" style={styles.previewTitle}>
              {title.trim()}
            </Text>

            <HStack space="xs" style={styles.previewMetaRow}>
              <CalendarIcon size={14} color={colors.textSecondary} />
              <Text size="xs" subtle>
                Термін: {formatTaskDueDate(dueDate)}
              </Text>
            </HStack>

            <HStack space="xs" style={styles.previewMetaRow}>
              <Scroll size={14} color={colors.textSecondary} />
              <Text size="xs" subtle numberOfLines={1} style={styles.flex1}>
                {selectedCase
                  ? `№ ${selectedCase.caseNumber} — ${selectedCase.title}`
                  : "Без прив'язки до справи"}
              </Text>
            </HStack>
          </VStack>
        </Card>

        <VStack space="sm" style={styles.step2Actions}>
          <PrimaryButton
            size="lg"
            style={styles.fullWidthBtn}
            onPress={handleSendToLawyer}
          >
            <ButtonIcon as={Send} size={17} />
            <ButtonText>Відправити адвокату</ButtonText>
          </PrimaryButton>

          <SecondaryButton
            size="lg"
            style={styles.fullWidthBtn}
            onPress={handleSaveAsDraft}
          >
            <ButtonIcon as={FileEdit} size={17} />
            <ButtonText>Зберегти як чернетку</ButtonText>
          </SecondaryButton>
        </VStack>
      </ScrollView>
    );
  }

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
  step2Container: {
    padding: 16,
    paddingBottom: 40,
    gap: 20,
  },
  step2Header: {
    marginTop: 4,
  },
  step2Subtitle: {
    lineHeight: 20,
    marginTop: 2,
  },
  previewCard: {
    padding: 16,
  },
  previewTitle: {
    lineHeight: 22,
  },
  previewMetaRow: {
    alignItems: "center",
    gap: 8,
  },
  step2Actions: {
    marginTop: 4,
  },
  fullWidthBtn: {
    width: "100%",
  },
  flex1: {
    flex: 1,
  },
});
