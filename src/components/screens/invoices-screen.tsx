import { toast } from "@/context/toast-context";
import {
  Badge,
  BadgeText,
  Button,
  ButtonIcon,
  ButtonText,
  Card,
  Chip,
  EmptyState,
  Heading,
  HStack,
  Input,
  ModalSheet,
  SectionHeader,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { PlusIcon, ReceiptIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { useState } from "react";
import { Linking, ScrollView, StyleSheet } from "react-native";

export function InvoicesScreen() {
  const { invoices, cases, markInvoicePaid, createInvoice } = useAppData();
  const { role, user } = useRole();
  const { colors } = useBaseTheme();

  const [filter, setFilter] = useState<"all" | "unpaid" | "paid">("all");

  // Modal for creating invoice (Lawyer)
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const selectedCaseId = cases[0]?.id ?? "";
  const [clientName, setClientName] = useState(cases[0]?.clientName ?? "");
  const [serviceTitle, setServiceTitle] = useState(
    "Комплексне представництво інтересів",
  );
  const [amountText, setAmountText] = useState("10000");

  const roleInvoices =
    role === "client"
      ? invoices.filter((inv) => !user?.id || inv.clientId === user.id)
      : invoices;

  const filteredInvoices = roleInvoices.filter((inv) => {
    if (filter === "unpaid") return inv.status !== "Сплачено";
    if (filter === "paid") return inv.status === "Сплачено";
    return true;
  });

  const handleCopyIban = (iban?: string) => {
    if (!iban) return;
    toast.success("Реквізити скопійовано", `IBAN: ${iban}\nПризначення: Оплата правової допомоги`);
  };

  const handleCreateInvoice = () => {
    const numAmount = parseFloat(amountText);
    if (!numAmount || numAmount <= 0) {
      toast.error("Помилка", "Введіть коректну суму рахунку.");
      return;
    }

    createInvoice({
      caseId: selectedCaseId || cases[0]?.id,
      clientName: clientName || "Клієнт",
      amount: numAmount,
      serviceTitle: serviceTitle || "Юридичні послуги",
    });

    setIsCreateOpen(false);
    toast.success("Створено", "Рахунок виставлено клієнту та залоговано в таймлайні!");
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      {role === "lawyer" && (
        <SectionHeader
          title="Керування рахунками"
          rightElement={
            <Button
              size="xs"
              action="primary"
              onPress={() => setIsCreateOpen(true)}
            >
              <ButtonIcon as={PlusIcon} size={14} />
              <ButtonText>Виставити</ButtonText>
            </Button>
          }
        />
      )}

      <HStack space="xs" style={styles.filterBar}>
        <Chip
          label="Всі"
          count={roleInvoices.length}
          selected={filter === "all"}
          onPress={() => setFilter("all")}
        />
        <Chip
          label="Очікують"
          selected={filter === "unpaid"}
          onPress={() => setFilter("unpaid")}
        />
        <Chip
          label="Оплачені"
          selected={filter === "paid"}
          onPress={() => setFilter("paid")}
        />
      </HStack>

      <VStack space="sm" style={styles.mt4}>
        {filteredInvoices.length === 0 ? (
          <EmptyState
            icon={<ReceiptIcon size={26} color={colors.textTertiary} />}
            title="Рахунків не знайдено"
            description="Змініть фільтр або створіть новий рахунок."
          />
        ) : (
          filteredInvoices.map((inv) => {
            const isPaid = inv.status === "Сплачено";

            return (
              <Card key={inv.id} variant="filled" style={styles.invoiceCard}>
                <VStack space="sm">
                  <HStack style={styles.justifyBetween}>
                    <VStack space="2xs">
                      <HStack space="xs">
                        <ReceiptIcon size={15} color={colors.accent} />
                        <Heading size="sm" weight="semibold">
                          Рахунок № {inv.number}
                        </Heading>
                      </HStack>
                      <Text size="2xs" subtle>
                        від {inv.date} • сплатити до {inv.dueDate}
                      </Text>
                    </VStack>
                    <Badge action={isPaid ? "success" : "warning"}>
                      <BadgeText action={isPaid ? "success" : "warning"}>
                        {inv.status}
                      </BadgeText>
                    </Badge>
                  </HStack>

                  <VStack space="2xs">
                    <Text size="xs" weight="medium">
                      Послуга: {inv.serviceTitle}
                    </Text>
                    <Text size="xs" subtle>
                      {inv.caseTitle} • Клієнт: {inv.clientName}
                    </Text>
                  </VStack>

                  <HStack style={styles.justifyBetween}>
                    <Text size="lg" weight="bold">
                      {inv.amount.toLocaleString()} грн
                    </Text>

                    {role === "lawyer" && !isPaid && (
                      <Button
                        size="xs"
                        action="positive"
                        onPress={() => markInvoicePaid(inv.id)}
                      >
                        <ButtonText>Встановити «Оплачено»</ButtonText>
                      </Button>
                    )}

                    {role === "client" && !isPaid && (
                      <HStack space="xs">
                        {Boolean(inv.iban) && (
                          <Button
                            size="xs"
                            variant="outline"
                            action="default"
                            onPress={() => handleCopyIban(inv.iban)}
                          >
                            <ButtonText>IBAN</ButtonText>
                          </Button>
                        )}
                        {Boolean(inv.paymentLink) && (
                          <Button
                            size="xs"
                            action="primary"
                            onPress={() =>
                              Linking.openURL(inv.paymentLink!).catch(() =>
                                toast.error("Помилка", "Не вдалося відкрити платіжну сторінку"),
                              )
                            }
                          >
                            <ButtonText>Оплатити карткою ↗</ButtonText>
                          </Button>
                        )}
                      </HStack>
                    )}
                  </HStack>
                </VStack>
              </Card>
            );
          })
        )}
      </VStack>

      <ModalSheet
        visible={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Виставити рахунок клієнту"
        footer={
          <>
            <Button
              size="sm"
              variant="outline"
              action="default"
              onPress={() => setIsCreateOpen(false)}
            >
              <ButtonText>Скасувати</ButtonText>
            </Button>
            <Button size="sm" action="primary" onPress={handleCreateInvoice}>
              <ButtonText>Виставити рахунок</ButtonText>
            </Button>
          </>
        }
      >
        <Input
          label="Клієнт"
          value={clientName}
          onChangeText={setClientName}
          placeholder="ПІБ клієнта"
        />
        <Input
          label="Призначення / Послуга"
          value={serviceTitle}
          onChangeText={setServiceTitle}
          placeholder="напр. Підготовка позовної заяви"
        />
        <Input
          label="Сума (грн)"
          keyboardType="numeric"
          value={amountText}
          onChangeText={setAmountText}
        />
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  filterBar: {
    alignSelf: "flex-start",
  },
  mt4: {
    marginTop: 14,
  },
  invoiceCard: {
    padding: 14,
  },
});
