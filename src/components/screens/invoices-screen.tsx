import {
  Badge,
  BadgeText,
  Button,
  ButtonText,
  Card,
  Heading,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import { PlusIcon, ReceiptIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

export function InvoicesScreen() {
  const { invoices, cases, markInvoicePaid, createInvoice } = useAppData();
  const { role, user } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  const [filter, setFilter] = useState<"all" | "unpaid" | "paid">("all");

  // Modal for creating invoice (Lawyer)
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState(cases[0]?.id ?? "");
  const [clientName, setClientName] = useState(cases[0]?.clientName ?? "");
  const [serviceTitle, setServiceTitle] = useState(
    "Комплексне представництво інтересів",
  );
  const [amountText, setAmountText] = useState("10000");

  // Filter invoices for client vs lawyer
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
    Alert.alert(
      "Реквізити скопійовано",
      `IBAN: ${iban}\nПризначення: Оплата правової допомоги`,
    );
  };

  const handleCreateInvoice = () => {
    const numAmount = parseFloat(amountText);
    if (!numAmount || numAmount <= 0) {
      Alert.alert("Помилка", "Введіть коректну суму рахунку.");
      return;
    }

    createInvoice({
      caseId: selectedCaseId || cases[0]?.id,
      clientName: clientName || "Клієнт",
      amount: numAmount,
      serviceTitle: serviceTitle || "Юридичні послуги",
    });

    setIsCreateOpen(false);
    Alert.alert(
      "Створено",
      "Рахунок виставлено клієнту та залоговано в таймлайні!",
    );
  };

  const modalBg = isDark ? "#1E293B" : "#FFFFFF";
  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Lawyer create invoice action bar if needed */}
      {role === "lawyer" && (
        <HStack style={[styles.justifyBetween, styles.lawyerBar]}>
          <Text size="xs" subtle weight="semibold">
            Керування рахунками
          </Text>
          <Button
            size="sm"
            action="primary"
            onPress={() => setIsCreateOpen(true)}
          >
            <HStack space="2xs">
              <PlusIcon size={16} color="#FFFFFF" />
              <ButtonText>Виставити</ButtonText>
            </HStack>
          </Button>
        </HStack>
      )}

      {/* Filter tabs */}
      <HStack space="xs" style={styles.filterBar}>
        <Button
          size="xs"
          variant={filter === "all" ? "solid" : "outline"}
          action={filter === "all" ? "primary" : "default"}
          onPress={() => setFilter("all")}
        >
          <ButtonText>Всі ({roleInvoices.length})</ButtonText>
        </Button>
        <Button
          size="xs"
          variant={filter === "unpaid" ? "solid" : "outline"}
          action={filter === "unpaid" ? "primary" : "default"}
          onPress={() => setFilter("unpaid")}
        >
          <ButtonText>Очікують</ButtonText>
        </Button>
        <Button
          size="xs"
          variant={filter === "paid" ? "solid" : "outline"}
          action={filter === "paid" ? "primary" : "default"}
          onPress={() => setFilter("paid")}
        >
          <ButtonText>Оплачені</ButtonText>
        </Button>
      </HStack>

      {/* Invoices list */}
      <VStack space="md" style={styles.mt4}>
        {filteredInvoices.map((inv) => {
          const isPaid = inv.status === "Сплачено";

          return (
            <Card key={inv.id} variant="elevated" style={styles.invoiceCard}>
              <VStack space="sm">
                <HStack style={styles.justifyBetween}>
                  <VStack space="2xs">
                    <HStack space="xs">
                      <ReceiptIcon size={16} color="#2563EB" />
                      <Heading size="sm">Рахунок № {inv.number}</Heading>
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

                  {/* Actions for Lawyer */}
                  {role === "lawyer" && !isPaid && (
                    <Button
                      size="xs"
                      action="positive"
                      onPress={() => markInvoicePaid(inv.id)}
                    >
                      <ButtonText>Встановити «Оплачено»</ButtonText>
                    </Button>
                  )}

                  {/* Actions for Client */}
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
                              Alert.alert(
                                "Помилка",
                                "Не вдалося відкрити платіжну сторінку",
                              ),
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
        })}
      </VStack>

      {/* MODAL: Create Invoice (Lawyer) */}
      <Modal visible={isCreateOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
            <Heading size="md" style={styles.mb2}>
              Виставити рахунок клієнту
            </Heading>

            <VStack space="sm">
              <VStack space="2xs">
                <Text size="xs" weight="medium">
                  Клієнт:
                </Text>
                <TextInput
                  value={clientName}
                  onChangeText={setClientName}
                  placeholder="ПІБ клієнта"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />
              </VStack>

              <VStack space="2xs">
                <Text size="xs" weight="medium">
                  Призначення / Послуга:
                </Text>
                <TextInput
                  value={serviceTitle}
                  onChangeText={setServiceTitle}
                  placeholder="напр. Підготовка позовної заяви"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />
              </VStack>

              <VStack space="2xs">
                <Text size="xs" weight="medium">
                  Сума (грн):
                </Text>
                <TextInput
                  keyboardType="numeric"
                  value={amountText}
                  onChangeText={setAmountText}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />
              </VStack>
            </VStack>

            <HStack space="sm" style={styles.modalButtons}>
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
            </HStack>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  lawyerBar: {
    marginBottom: 12,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "100%",
    maxWidth: 480,
    borderRadius: 16,
    padding: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  modalButtons: {
    marginTop: 18,
    justifyContent: "flex-end",
  },
  mb2: {
    marginBottom: 12,
  },
});
