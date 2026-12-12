import {
  Card,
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
import { Briefcase, Mail, MapPin, Phone } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

export function ContactSettingsScreen() {
  const { role, user } = useRole();
  const { colors } = useBaseTheme();

  const statusLabel =
    role === "lawyer" ? "Практикуючий адвокат" : "Активний довіритель";

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Основні контакти" />
        <Card variant="elevated" style={styles.groupedCard}>
          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Phone
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" subtle>
                Телефон
              </Text>
            </HStack>
            <Text size="sm" weight="semibold" style={styles.rowValue}>
              {user?.phone || "Не вказано"}
            </Text>
          </HStack>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Mail size={18} color={colors.textSecondary} strokeWidth={1.75} />
              <Text size="sm" subtle>
                Email
              </Text>
            </HStack>
            <Text size="sm" weight="semibold" style={styles.rowValue}>
              {user?.email || "Не вказано"}
            </Text>
          </HStack>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowLabelGroup}>
              <MapPin
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" subtle>
                Адреса
              </Text>
            </HStack>
            <Text size="sm" weight="semibold" style={styles.rowValue}>
              {user?.address || "Не вказано"}
            </Text>
          </HStack>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Briefcase
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" subtle>
                Статус
              </Text>
            </HStack>
            <Text size="sm" weight="semibold" style={styles.rowValue}>
              {statusLabel}
            </Text>
          </HStack>
        </Card>
      </VStack>
    </ScrollView>
  );
}

interface EditContactSettingsScreenProps {
  onSaved: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditContactSettingsScreen({
  onSaved,
  submitRef,
}: EditContactSettingsScreenProps) {
  const { user, isDemoMode, updateProfile } = useRole();

  const [isSaving, setIsSaving] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [address, setAddress] = useState(user?.address ?? "");

  const handleSave = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const res = await updateProfile({
        name: name.trim() || user?.name || "",
        phone: phone.trim(),
        address: address.trim(),
      });
      if (res.error) {
        toast.error("Помилка", res.error);
        return;
      }
      toast.success("Оновлено", "Контактну інформацію збережено!");
      onSaved();
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, name, phone, address, user?.name, updateProfile, onSaved]);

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
      <Input label="Ім'я / ПІБ" value={name} onChangeText={setName} />
      <Input
        label="Телефон"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <Input
        label={`Email${!isDemoMode ? " (змінюється через Auth)" : ""}`}
        value={email}
        onChangeText={setEmail}
        editable={isDemoMode}
        style={!isDemoMode ? { opacity: 0.6 } : undefined}
      />
      <Input
        label="Адреса"
        value={address}
        onChangeText={setAddress}
        placeholder="м. Київ, вул. ..."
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
