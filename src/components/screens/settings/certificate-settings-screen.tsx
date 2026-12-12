import {
  Card,
  DatePickerField,
  FormScreenLayout,
  HStack,
  Input,
  SectionHeader,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { Calendar, IdCard, Stamp } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

export function CertificateSettingsScreen() {
  const { user } = useRole();
  const { colors } = useBaseTheme();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Реквізити свідоцтва" />
        <Card variant="elevated" style={styles.groupedCard}>
          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowLabelGroup}>
              <IdCard
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" subtle>
                Номер
              </Text>
            </HStack>
            <Text size="sm" weight="semibold" style={styles.rowValue}>
              {user?.certificateNumber || "—"}
            </Text>
          </HStack>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Calendar
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" subtle>
                Дата видачі
              </Text>
            </HStack>
            <Text size="sm" weight="semibold" style={styles.rowValue}>
              {user?.certificateDate || "—"}
            </Text>
          </HStack>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Stamp
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" subtle>
                Ким видано
              </Text>
            </HStack>
            <Text size="sm" weight="semibold" style={styles.rowValue}>
              {user?.certificateIssuedBy || "—"}
            </Text>
          </HStack>
        </Card>
      </VStack>
    </ScrollView>
  );
}

interface EditCertificateSettingsScreenProps {
  onSaved: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditCertificateSettingsScreen({
  onSaved,
  submitRef,
}: EditCertificateSettingsScreenProps) {
  const { user, updateProfile } = useRole();

  const [isSaving, setIsSaving] = useState(false);
  const [certNum, setCertNum] = useState(user?.certificateNumber ?? "");
  const [certDate, setCertDate] = useState(user?.certificateDate ?? "");
  const [certIssuer, setCertIssuer] = useState(user?.certificateIssuedBy ?? "");

  const handleSave = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const res = await updateProfile({
        certificateNumber: certNum.trim(),
        certificateDate: certDate.trim(),
        certificateIssuedBy: certIssuer.trim(),
      });
      if (res.error) {
        toast.error("Помилка", res.error);
        return;
      }
      toast.success("Оновлено", "Дані свідоцтва збережено!");
      onSaved();
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, certNum, certDate, certIssuer, updateProfile, onSaved]);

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
    <FormScreenLayout isSubmitting={isSaving}>
      <Input
        label="Номер свідоцтва"
        value={certNum}
        onChangeText={setCertNum}
        placeholder="напр. № 004812"
      />
      <DatePickerField
        label="Дата видачі"
        format="dmy"
        value={certDate}
        onChange={setCertDate}
      />
      <Input
        label="Ким видано"
        value={certIssuer}
        onChangeText={setCertIssuer}
        placeholder="Рада адвокатів..."
      />
    </FormScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 20,
  },
  groupedCard: {
    padding: 0,
    overflow: "hidden",
  },
  infoRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  rowLabelGroup: {
    alignItems: "center",
    flexShrink: 0,
  },
  rowValue: {
    flex: 1,
    textAlign: "right",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
});
