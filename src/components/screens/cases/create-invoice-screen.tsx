import { getLocalTodayStr } from "@/components/screens/tasks/task-card-item";
import { DatePickerField, FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useState } from "react";

interface CreateInvoiceScreenProps {
  caseId: string;
  clientName: string;
  onCancel: () => void;
  onSuccess: () => void;
}

export function CreateInvoiceScreen({
  caseId,
  clientName,
  onCancel,
  onSuccess,
}: CreateInvoiceScreenProps) {
  const { createInvoice } = useAppData();

  const [number, setNumber] = useState("");
  const [amount, setAmount] = useState("12000");
  const [serviceTitle, setServiceTitle] = useState(
    "Представництво інтересів у суді"
  );
  const [dueDate, setDueDate] = useState(() => getLocalTodayStr());

  const handleSubmit = () => {
    const num = parseFloat(amount);
    if (!num || num <= 0) {
      toast.error("Помилка", "Вкажіть коректну суму.");
      return;
    }
    createInvoice({
      caseId,
      clientName,
      amount: num,
      serviceTitle: serviceTitle.trim() || "Юридичні послуги",
      dueDate: dueDate.trim() || undefined,
      number: number.trim() || undefined,
      status: "Виставлено",
    });
    onSuccess();
    toast.success("Створено", "Новий рахунок успішно виставлено!");
  };

  return (
    <FormScreenLayout
      submitLabel="Створити"
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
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
