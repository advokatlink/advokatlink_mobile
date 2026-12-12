import { getLocalTodayStr } from "@/components/screens/tasks/task-card-item";
import {
  Chip,
  DatePickerField,
  FormScreenLayout,
  HStack,
  Input,
  SelectDropdown,
  Text,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseClientSummary } from "@/data/mock-data";
import { formatBankDetails, useBankTemplates } from "@/lib/bank-templates";
import React, { useCallback, useEffect, useMemo, useState } from "react";

interface CreateInvoiceScreenProps {
  caseId: string;
  clientName: string;
  caseClients?: CaseClientSummary[];
  onSuccess: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function CreateInvoiceScreen({
  caseId,
  clientName,
  caseClients = [],
  onSuccess,
  submitRef,
}: CreateInvoiceScreenProps) {
  const { createInvoice } = useAppData();
  const { templates, defaultTemplate } = useBankTemplates();

  const [selectedClientId, setSelectedClientId] = useState<string>(
    caseClients[0]?.id ?? "",
  );
  const [amount, setAmount] = useState("12000");
  const [serviceTitle, setServiceTitle] = useState(
    "Представництво інтересів у суді",
  );
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

  // undefined = auto-use defaultTemplate, null = "Без шаблону", string = chosen template id
  const [selectedTemplateId, setSelectedTemplateId] = useState<
    string | null | undefined
  >(undefined);
  const [editedTemplatePurpose, setEditedTemplatePurpose] = useState<{
    templateId: string;
    value: string;
  } | null>(null);

  // Manual bank details (used when "Без шаблону" is selected)
  const [manualIban, setManualIban] = useState("");
  const [manualRecipient, setManualRecipient] = useState("");
  const [manualEdrpou, setManualEdrpou] = useState("");
  const [manualBankName, setManualBankName] = useState("");
  const [manualPaymentPurpose, setManualPaymentPurpose] = useState("");
  const [manualPaymentLink, setManualPaymentLink] = useState("");

  const clientOptions = useMemo(
    () =>
      caseClients.map((client) => ({
        value: client.id,
        label: client.name,
        subtitle: client.phone || client.email || undefined,
      })),
    [caseClients],
  );

  const effectiveClientId = caseClients.some((c) => c.id === selectedClientId)
    ? selectedClientId
    : (caseClients[0]?.id ?? "");

  const selectedClient = caseClients.find((c) => c.id === effectiveClientId);

  const activeTemplate =
    selectedTemplateId === undefined
      ? defaultTemplate
      : selectedTemplateId === null
        ? null
        : (templates.find((t) => t.id === selectedTemplateId) ?? null);

  const isManualMode = activeTemplate === null;

  const ibanValue = isManualMode ? manualIban : activeTemplate.iban;
  const recipientValue = isManualMode
    ? manualRecipient
    : activeTemplate.recipient;
  const edrpouValue = isManualMode
    ? manualEdrpou
    : (activeTemplate.edrpou ?? "");
  const bankNameValue = isManualMode
    ? manualBankName
    : (activeTemplate.bankName ?? "");
  const paymentPurposeValue = isManualMode
    ? manualPaymentPurpose
    : editedTemplatePurpose?.templateId === activeTemplate.id
      ? editedTemplatePurpose.value
      : (activeTemplate.paymentPurpose ?? "");
  const paymentLinkValue = isManualMode
    ? manualPaymentLink
    : (activeTemplate.paymentLink ?? "");

  const handleSelectTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    setEditedTemplatePurpose(null);
  };

  const handleSelectNoTemplate = () => {
    setSelectedTemplateId(null);
  };

  const handlePaymentPurposeChange = (text: string) => {
    if (isManualMode) {
      setManualPaymentPurpose(text);
    } else {
      setEditedTemplatePurpose({
        templateId: activeTemplate.id,
        value: text,
      });
    }
  };

  const handleSubmit = useCallback(() => {
    if (caseClients.length > 0 && !selectedClient) {
      toast.error("Помилка", "Оберіть клієнта для виставлення рахунку.");
      return;
    }

    const num = parseFloat(amount);
    if (!num || num <= 0) {
      toast.error("Помилка", "Вкажіть коректну суму.");
      return;
    }

    const cleanIban = ibanValue.replace(/\s+/g, "").toUpperCase();
    const formattedDetails = formatBankDetails({
      iban: cleanIban,
      recipient: recipientValue,
      edrpou: edrpouValue,
      bankName: bankNameValue,
      paymentPurpose: paymentPurposeValue,
    });

    createInvoice({
      caseId,
      clientId: selectedClient?.id || undefined,
      clientName: selectedClient?.name ?? clientName,
      amount: num,
      serviceTitle: serviceTitle.trim() || "Юридичні послуги",
      dueDate: dueDate.trim() || undefined,
      iban: formattedDetails.trim() || undefined,
      paymentLink: paymentLinkValue.trim() || undefined,
      status: "Виставлено",
    });
    onSuccess();
    toast.success("Створено", "Новий рахунок успішно виставлено!");
  }, [
    caseClients.length,
    selectedClient,
    amount,
    ibanValue,
    recipientValue,
    edrpouValue,
    bankNameValue,
    paymentPurposeValue,
    paymentLinkValue,
    caseId,
    clientName,
    serviceTitle,
    dueDate,
    createInvoice,
    onSuccess,
  ]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSubmit;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSubmit]);

  return (
    <FormScreenLayout>
      <SelectDropdown
        label="Клієнт (платник)"
        placeholder="Оберіть клієнта"
        emptyText="До цієї справи не додано жодного клієнта"
        options={clientOptions}
        value={effectiveClientId || null}
        onChange={setSelectedClientId}
      />

      <Input
        label="Сума (грн)"
        placeholder="0"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />

      <Input
        label="Опис / Послуга"
        placeholder="Введіть опис послуги"
        value={serviceTitle}
        onChangeText={setServiceTitle}
      />

      <DatePickerField
        label="Крайній термін оплати"
        value={dueDate}
        onChange={setDueDate}
      />

      <VStack space="xs">
        <Text size="xs" subtle weight="medium">
          Шаблон банківських реквізитів
        </Text>
        <HStack space="xs" style={{ flexWrap: "wrap", gap: 6 }}>
          {templates.map((tpl) => (
            <Chip
              key={tpl.id}
              label={tpl.name}
              selected={activeTemplate?.id === tpl.id}
              onPress={() => handleSelectTemplate(tpl.id)}
            />
          ))}
          <Chip
            label="Без шаблону"
            selected={isManualMode}
            onPress={handleSelectNoTemplate}
          />
        </HStack>
      </VStack>

      <Input
        label="IBAN"
        placeholder="UA000000000000000000000000000"
        autoCapitalize="characters"
        value={ibanValue}
        onChangeText={setManualIban}
        editable={isManualMode}
      />

      <Input
        label="Отримувач"
        placeholder="ФОП / Адвокатське бюро..."
        value={recipientValue}
        onChangeText={setManualRecipient}
        editable={isManualMode}
      />

      <Input
        label="ЄДРПОУ / ІПН"
        placeholder="1234567890"
        keyboardType="numeric"
        value={edrpouValue}
        onChangeText={setManualEdrpou}
        editable={isManualMode}
      />

      <Input
        label="Назва банку"
        placeholder="АТ КБ «ПриватБанк»"
        value={bankNameValue}
        onChangeText={setManualBankName}
        editable={isManualMode}
      />

      <Input
        label="Призначення платежу"
        placeholder="Оплата правової допомоги"
        value={paymentPurposeValue}
        onChangeText={handlePaymentPurposeChange}
      />

      <Input
        label="Посилання на оплату"
        placeholder="https://..."
        autoCapitalize="none"
        keyboardType="url"
        value={paymentLinkValue}
        onChangeText={setManualPaymentLink}
        editable={isManualMode}
      />
    </FormScreenLayout>
  );
}
