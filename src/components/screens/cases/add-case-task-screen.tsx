import {
  formatTaskDueDate,
  getLocalTodayStr,
} from "@/components/screens/tasks/task-card-item";
import {
  ButtonIcon,
  ButtonText,
  Card,
  DatePickerField,
  FormScreenLayout,
  Heading,
  HStack,
  Input,
  PrimaryButton,
  SecondaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { CalendarIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { FileEdit, Send } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";

interface AddCaseTaskScreenProps {
  caseId: string;
  role: "lawyer" | "client" | null;
  onSuccess: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
  backRef?: React.MutableRefObject<(() => boolean) | null>;
  onStepChange?: (step: 1 | 2) => void;
}

export function AddCaseTaskScreen({
  caseId,
  role,
  onSuccess,
  submitRef,
  backRef,
  onStepChange,
}: AddCaseTaskScreenProps) {
  const { proposeTask } = useAppData();
  const { colors } = useBaseTheme();

  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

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
      toast.error("Помилка", "Введіть опис задачі.");
      return;
    }

    if (role === "client") {
      setStep(2);
      return;
    }

    proposeTask(caseId, title.trim(), dueDate.trim() || undefined, "Активна");
    onSuccess();
    toast.success("Збережено", "Задачу додано до справи!");
  }, [role, title, caseId, dueDate, proposeTask, onSuccess]);

  const handleSaveAsDraft = () => {
    proposeTask(caseId, title.trim(), dueDate.trim() || undefined, "Чернетка");
    onSuccess();
    toast.info("Чернетка", "Завдання збережено як чернетку.");
  };

  const handleSendToLawyer = () => {
    proposeTask(
      caseId,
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
    <FormScreenLayout>
      <Input
        label="Опис задачі"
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
  );
}

const styles = StyleSheet.create({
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
});
