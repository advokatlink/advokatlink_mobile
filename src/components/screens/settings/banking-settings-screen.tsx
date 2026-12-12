import {
  Card,
  EmptyState,
  FormScreenLayout,
  HStack,
  Input,
  Text,
  useBaseTheme,
  VStack
} from "@/components/ui";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { BankTemplate, useBankTemplates } from "@/lib/bank-templates";
import { ChevronRight, Landmark } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";

interface BankingSettingsScreenProps {
  onCreate: () => void;
  onEdit: (template: BankTemplate) => void;
}

export function BankingSettingsScreen({ onEdit }: BankingSettingsScreenProps) {
  const { colors } = useBaseTheme();
  const { templates } = useBankTemplates();

  const isEmpty = templates.length === 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        isEmpty && styles.emptyContainer,
      ]}
    >
      {isEmpty ? (
        <EmptyState
          image={EMPTY_STATE_IMAGES.invoices}
          title="Реквізитів поки немає"
          description="Додайте IBAN та дані отримувача, щоб автоматично підставляти їх під час створення рахунків для клієнтів."
        />
      ) : (
        <VStack space="sm">
          {/* <SectionHeader title="Шаблони реквізитів" /> */}
          {templates.map((tpl) => (
            <TouchableOpacity
              key={tpl.id}
              activeOpacity={0.7}
              onPress={() => onEdit(tpl)}
            >
              <Card variant="elevated" style={styles.templateCard}>
                <HStack space="md" style={styles.templateCardRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.tags.info.bg },
                    ]}
                  >
                    <Landmark
                      size={20}
                      color={colors.tags.info.text}
                      strokeWidth={1.75}
                    />
                  </View>

                  <VStack space="2xs" style={styles.flex1}>
                    <HStack space="xs" style={styles.titleRow}>
                      <Text
                        size="md"
                        weight="semibold"
                        numberOfLines={1}
                        style={styles.flexShrink}
                      >
                        {tpl.name}
                      </Text>
                    </HStack>

                    <Text size="xs" subtle numberOfLines={1}>
                      {tpl.iban}
                    </Text>
                    {/* {tpl.isDefault && (
                      <Badge action="info">
                        <BadgeText action="info">За замовчуванням</BadgeText>
                      </Badge>
                    )} */}
                  </VStack>

                  <ChevronRight
                    size={18}
                    color={colors.textTertiary}
                    strokeWidth={1.75}
                  />
                </HStack>
              </Card>
            </TouchableOpacity>
          ))}
        </VStack>
      )}
    </ScrollView>
  );
}

interface BankTemplateFormScreenProps {
  template?: BankTemplate | null;
  onDone: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function BankTemplateFormScreen({
  template,
  onDone,
  submitRef,
}: BankTemplateFormScreenProps) {
  const { user } = useRole();
  const { templates, addTemplate, updateTemplate, deleteTemplate } =
    useBankTemplates();

  const [isSaving, setIsSaving] = useState(false);
  const [name, setName] = useState(template?.name ?? "");
  const [recipient, setRecipient] = useState(
    template?.recipient ?? user?.name ?? "",
  );
  const [edrpou, setEdrpou] = useState(template?.edrpou ?? "");
  const [bankName, setBankName] = useState(template?.bankName ?? "");
  const [iban, setIban] = useState(template?.iban ?? "");
  const [paymentPurpose, setPaymentPurpose] = useState(
    template?.paymentPurpose ?? "Оплата правової допомоги",
  );
  const [paymentLink, setPaymentLink] = useState(template?.paymentLink ?? "");
  const [isDefault, setIsDefault] = useState(
    template ? template.isDefault : templates.length === 0,
  );

  const handleSave = useCallback(async () => {
    if (isSaving) return;
    const cleanIban = iban.replace(/\s+/g, "").toUpperCase();
    if (!cleanIban) {
      toast.error("Помилка", "Вкажіть номер рахунку IBAN.");
      return;
    }
    const cleanName = name.trim() || bankName.trim() || "Основні реквізити";
    const payload = {
      name: cleanName,
      recipient: recipient.trim(),
      edrpou: edrpou.trim() || undefined,
      bankName: bankName.trim() || undefined,
      iban: cleanIban,
      paymentPurpose: paymentPurpose.trim() || undefined,
      paymentLink: paymentLink.trim() || undefined,
      isDefault,
    };

    setIsSaving(true);
    try {
      const res = template
        ? await updateTemplate(template.id, payload)
        : await addTemplate(payload);

      if (res.error) {
        toast.error("Помилка", res.error);
        return;
      }

      toast.success(
        template ? "Оновлено" : "Додано",
        template
          ? "Шаблон реквізитів збережено!"
          : "Новий шаблон реквізитів створено!",
      );
      onDone();
    } finally {
      setIsSaving(false);
    }
  }, [
    isSaving,
    iban,
    name,
    bankName,
    recipient,
    edrpou,
    paymentPurpose,
    paymentLink,
    isDefault,
    template,
    updateTemplate,
    addTemplate,
    onDone,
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

  const handleDelete = () => {
    if (!template || isSaving) return;
    Alert.alert(
      "Видалити шаблон?",
      `Шаблон «${template.name}» буде видалено зі списку реквізитів.`,
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: async () => {
            setIsSaving(true);
            try {
              const res = await deleteTemplate(template.id);
              if (res.error) {
                toast.error("Помилка", res.error);
                return;
              }
              toast.success("Видалено", "Шаблон реквізитів видалено.");
              onDone();
            } finally {
              setIsSaving(false);
            }
          },
        },
      ],
    );
  };

  return (
    <FormScreenLayout
      isSubmitting={isSaving}
      onDelete={template ? handleDelete : undefined}
      deleteLabel="Видалити реквізити"
    >
      <Input
        label="Назва шаблону"
        value={name}
        onChangeText={setName}
        placeholder="напр. ФОП — ПриватБанк"
      />
      <Input
        label="IBAN *"
        value={iban}
        onChangeText={setIban}
        autoCapitalize="characters"
        placeholder="UA000000000000000000000000000"
      />
      <Input
        label="Отримувач"
        value={recipient}
        onChangeText={setRecipient}
        placeholder="ФОП / Адвокатське бюро..."
      />
      <Input
        label="ЄДРПОУ / ІПН (опціонально)"
        value={edrpou}
        onChangeText={setEdrpou}
        keyboardType="numeric"
        placeholder="1234567890"
      />
      <Input
        label="Назва банку (опціонально)"
        value={bankName}
        onChangeText={setBankName}
        placeholder="АТ КБ «ПриватБанк»"
      />
      <Input
        label="Призначення платежу"
        value={paymentPurpose}
        onChangeText={setPaymentPurpose}
        placeholder="Оплата правової допомоги"
      />
      <Input
        label="Посилання на оплату (опціонально)"
        value={paymentLink}
        onChangeText={setPaymentLink}
        autoCapitalize="none"
        keyboardType="url"
        placeholder="https://..."
      />
      <HStack style={styles.defaultSwitchRow}>
        <Text size="sm" weight="medium">
          Використовувати за замовчуванням
        </Text>
        <Switch value={isDefault} onValueChange={setIsDefault} />
      </HStack>
    </FormScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  templateCard: {
    padding: 14,
  },
  templateCardRow: {
    alignItems: "center",
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  titleRow: {
    alignItems: "center",
    flexWrap: "wrap",
  },
  flex1: {
    flex: 1,
  },
  flexShrink: {
    flexShrink: 1,
  },
  defaultSwitchRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
});
