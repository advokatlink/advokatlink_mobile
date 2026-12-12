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
import { InvoiceItem, InvoiceStatus } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView } from "react-native";

const INVOICE_STATUSES: InvoiceStatus[] = [
  "Виставлено",
  "Сплачено",
  "Частково сплачено",
  "Скасовано",
];

interface EditInvoiceScreenProps {
  invoice: InvoiceItem;
  role: "lawyer" | "client" | null;
  onSaved: (updated: {
    number: string;
    amount: number;
    paidAmount?: number;
    serviceTitle: string;
    dueDate: string;
    status: InvoiceStatus;
  }) => void;
  onDeleted: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditInvoiceScreen({
  invoice,
  role,
  onSaved,
  onDeleted,
  submitRef,
}: EditInvoiceScreenProps) {
  const { updateInvoice, deleteInvoice } = useAppData();

  const [number, setNumber] = useState(invoice.number);
  const [amount, setAmount] = useState(String(invoice.amount));
  const [serviceTitle, setServiceTitle] = useState(invoice.serviceTitle);
  const [dueDate, setDueDate] = useState(invoice.dueDate);
  const [status, setStatus] = useState<InvoiceStatus>(invoice.status);
  const [paidAmount, setPaidAmount] = useState(
    invoice.paidAmount && invoice.paidAmount > 0
      ? String(invoice.paidAmount)
      : "",
  );

  const handleSave = useCallback(() => {
    const num = parseFloat(amount);
    if (!num || num <= 0) {
      toast.error("Помилка", "Вкажіть коректну суму.");
      return;
    }

    let resolvedPaidAmount = 0;
    if (status === "Частково сплачено") {
      const parsedPaid = parseFloat(
        paidAmount.replace(/\s+/g, "").replace(",", "."),
      );
      if (!Number.isFinite(parsedPaid) || parsedPaid <= 0) {
        toast.error("Помилка", "Вкажіть коректну сплачену суму.");
        return;
      }
      if (parsedPaid >= num) {
        toast.error(
          "Помилка",
          "Для часткової оплати сума має бути меншою за загальну суму рахунку.",
        );
        return;
      }
      resolvedPaidAmount = parsedPaid;
    } else if (status === "Сплачено") {
      resolvedPaidAmount = num;
    }

    const payload = {
      number: number.trim(),
      amount: num,
      paidAmount: resolvedPaidAmount,
      serviceTitle: serviceTitle.trim(),
      dueDate: dueDate.trim(),
      status,
    };
    updateInvoice(invoice.id, payload);
    onSaved(payload);
    toast.success("Оновлено", "Рахунок успішно відредаговано!");
  }, [
    amount,
    paidAmount,
    number,
    serviceTitle,
    dueDate,
    status,
    invoice.id,
    updateInvoice,
    onSaved,
  ]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSave;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSave]);

  const handleDelete = () => {
    Alert.alert(
      "Видалити рахунок?",
      "Рахунок буде переміщено в архів (Soft Delete).",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            deleteInvoice(invoice.id);
            onDeleted();
            toast.success("Видалено", "Рахунок видалено.");
          },
        },
      ]
    );
  };

  return (
    <FormScreenLayout
      onDelete={role === "lawyer" ? handleDelete : undefined}
      deleteLabel="Видалити рахунок"
    >
      <Input label="Номер рахунку" value={number} onChangeText={setNumber} />

      <Input
        label="Сума (грн)"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />

      <Input
        label="Послуга / Опис"
        multiline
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
          Статус
        </Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          <HStack space="xs">
            {INVOICE_STATUSES.map((st) => (
              <Chip
                key={st}
                label={st}
                selected={status === st}
                onPress={() => setStatus(st)}
              />
            ))}
          </HStack>
        </ScrollView>
      </VStack>

      {status === "Частково сплачено" && (
        <Input
          label="Сплачена сума (грн)"
          placeholder="0"
          keyboardType="numeric"
          value={paidAmount}
          onChangeText={setPaidAmount}
        />
      )}
    </FormScreenLayout>
  );
}
