import { getLocalTodayStr } from "@/components/screens/tasks/task-card-item";
import {
  Chip,
  DatePickerField,
  FormScreenLayout,
  HStack,
  Input,
  Text,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseClientSummary } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";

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

  const [selectedClientId, setSelectedClientId] = useState<string>(
    caseClients[0]?.id ?? ""
  );
  const [number, setNumber] = useState("");
  const [amount, setAmount] = useState("12000");
  const [serviceTitle, setServiceTitle] = useState(
    "Представництво інтересів у суді"
  );
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

  const selectedClient = caseClients.find((c) => c.id === selectedClientId);

  const handleSubmit = useCallback(() => {
    const num = parseFloat(amount);
    if (!num || num <= 0) {
      toast.error("Помилка", "Вкажіть коректну суму.");
      return;
    }
    createInvoice({
      caseId,
      clientId: selectedClient?.id || undefined,
      clientName: selectedClient?.name ?? clientName,
      amount: num,
      serviceTitle: serviceTitle.trim() || "Юридичні послуги",
      dueDate: dueDate.trim() || undefined,
      number: number.trim() || undefined,
      status: "Виставлено",
    });
    onSuccess();
    toast.success("Створено", "Новий рахунок успішно виставлено!");
  }, [
    amount,
    caseId,
    selectedClient,
    clientName,
    serviceTitle,
    dueDate,
    number,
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
      {caseClients.length > 1 && (
        <VStack space="xs">
          <Text size="xs" subtle weight="medium">
            Клієнт (платник)
          </Text>
          <HStack space="xs" style={{ flexWrap: "wrap", gap: 6 }}>
            {caseClients.map((client) => (
              <Chip
                key={client.id}
                label={client.name}
                selected={selectedClientId === client.id}
                onPress={() => setSelectedClientId(client.id)}
              />
            ))}
          </HStack>
        </VStack>
      )}

      <Input
        label="Номер рахунку (опціонально)"
        placeholder="Введіть номер рахунку"
        value={number}
        onChangeText={setNumber}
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
    </FormScreenLayout>
  );
}
