import { toast } from "@/context/toast-context";
import {
  Badge,
  BadgeText,
  Button,
  ButtonText,
  Card,
  EmptyState,
  FilterSearchBar,
  FormScreenLayout,
  Heading,
  Input,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import {
  ChatIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
} from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { ClientContact } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

export interface ClientNavState {
  clientName: string | null;
  isCreating?: boolean;
}

interface ClientsScreenProps {
  initialSelectedClientId?: string | null;
  onOpenChatWithClient?: (clientId: string) => void;
  onOpenCaseDetail?: (caseId: string) => void;
  onClientNavChange?: (nav: ClientNavState) => void;
  activeClientNavRef?: React.MutableRefObject<(() => boolean) | null>;
  moreTriggerRef?: React.MutableRefObject<(() => void) | null>;
  addTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

function getClientInitials(name: string): string {
  const cleaned = name.replace(/[«»"'()]/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function ClientsScreen({
  initialSelectedClientId,
  onOpenChatWithClient,
  onOpenCaseDetail,
  onClientNavChange,
  activeClientNavRef,
  moreTriggerRef,
  addTriggerRef,
}: ClientsScreenProps) {
  const { clients, cases, addClient } = useAppData();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Top filter & search bar state
  const [clientFilter, setClientFilter] = useState<
    "Всі" | "Зі справами" | "Без справ"
  >("Всі");
  const [searchQuery, setSearchQuery] = useState("");

  // Create client form state
  const [isCreatingClient, setIsCreatingClient] = useState(false);
  const [isSubmittingClient, setIsSubmittingClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");

  const [selectedClient, setSelectedClient] = useState<ClientContact | null>(
    () => {
      if (initialSelectedClientId) {
        return clients.find((c) => c.id === initialSelectedClientId) ?? null;
      }
      return null;
    }
  );

  const handleBackToList = useCallback(() => {
    if (isCreatingClient) {
      setIsCreatingClient(false);
      return true;
    }
    if (selectedClient) {
      setSelectedClient(null);
      return true;
    }
    return false;
  }, [isCreatingClient, selectedClient]);

  // Always sync header state with selectedClient / isCreatingClient
  useEffect(() => {
    onClientNavChange?.({
      clientName: selectedClient ? selectedClient.name : null,
      isCreating: isCreatingClient,
    });
  }, [selectedClient, isCreatingClient, onClientNavChange]);

  // Assign back handler to parent ref so AppHeader back button works safely
  useEffect(() => {
    if (activeClientNavRef) {
      activeClientNavRef.current =
        selectedClient || isCreatingClient ? handleBackToList : null;
    }
  }, [activeClientNavRef, selectedClient, isCreatingClient, handleBackToList]);

  // Assign add handler to parent ref so AppHeader left (+) button works
  useEffect(() => {
    if (addTriggerRef) {
      addTriggerRef.current =
        !selectedClient && !isCreatingClient
          ? () => {
              setNewClientName("");
              setNewClientPhone("");
              setNewClientEmail("");
              setIsCreatingClient(true);
            }
          : null;
    }
  }, [addTriggerRef, selectedClient, isCreatingClient]);

  // Assign three-dots action handler to parent ref
  useEffect(() => {
    if (moreTriggerRef) {
      moreTriggerRef.current = selectedClient
        ? () => {
            Alert.alert(
              selectedClient.name,
              `Тел: ${selectedClient.phone}\nEmail: ${selectedClient.email}`,
              [
                {
                  text: "Написати в чат",
                  onPress: () => onOpenChatWithClient?.(selectedClient.id),
                },
                { text: "Закрити", style: "cancel" },
              ]
            );
          }
        : null;
    }
  }, [moreTriggerRef, selectedClient, onOpenChatWithClient]);

  // Theme colors
  const iconBg = isDark ? "#202020" : "#E7F3F8";
  const iosAvatarBg = isDark ? "#787774" : "#9B9A97";

  const handleCreateClient = async () => {
    if (isSubmittingClient) return;
    if (!newClientName.trim()) {
      toast.error("Помилка", "Вкажіть ПІБ або назву клієнта");
      return;
    }
    setIsSubmittingClient(true);
    try {
      const result = await addClient({
        name: newClientName.trim(),
        phone: newClientPhone.trim(),
        email: newClientEmail.trim(),
      });
      if (result.error) {
        toast.error("Помилка", result.error);
        return;
      }
      setIsCreatingClient(false);
      if (result.otpSent) {
        toast.success("Запрошення надіслано", `Клієнту на пошту ${newClientEmail.trim()} надіслано 6-значний OTP-код для першого входу та створення пароля.`);
      } else if (result.inviteCode) {
        const shareText = `Запрошення до кабінету «Мій адвокат».\nEmail: ${newClientEmail.trim()}\nКод: ${result.inviteCode}`;
        Alert.alert(
          "Клієнта додано",
          `Клієнта додано до кабінету, але OTP не вдалося надіслати автоматично (${result.otpError ?? "перевірте SMTP"}). Клієнт може запросити OTP у застосунку на вкладці «Увійти за OTP».`,
          [
            { text: "Закрити", style: "cancel" },
            {
              text: "Поділитися",
              onPress: () => {
                void Share.share({ message: shareText });
              },
            },
          ]
        );
      } else {
        toast.success("Додано", "Нового клієнта успішно додано!");
      }
    } finally {
      setIsSubmittingClient(false);
    }
  };

  // CREATE CLIENT FORM VIEW
  if (isCreatingClient) {
    return (
      <FormScreenLayout
        submitLabel="Додати клієнта"
        isSubmitting={isSubmittingClient}
        onCancel={() => setIsCreatingClient(false)}
        onSubmit={() => void handleCreateClient()}
      >
        <Input
          label="ПІБ або назва компанії"
          placeholder="Введіть ім'я клієнта"
          value={newClientName}
          onChangeText={setNewClientName}
        />
        <Input
          label="Телефон"
          placeholder="+380..."
          keyboardType="phone-pad"
          value={newClientPhone}
          onChangeText={setNewClientPhone}
        />
        <Input
          label="Email"
          placeholder="client@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={newClientEmail}
          onChangeText={setNewClientEmail}
        />
      </FormScreenLayout>
    );
  }

  // DETAIL VIEW
  if (selectedClient) {
    // Find all cases related to this client
    const clientCases = cases.filter(
      (c) =>
        c.clientId === selectedClient.id ||
        c.clientName.toLowerCase() === selectedClient.name.toLowerCase() ||
        (selectedClient.activeCaseNumber &&
          c.caseNumber === selectedClient.activeCaseNumber)
    );

    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
        {/* Client Contacts Card with quick communication buttons */}
        <VStack space="md">
          <Card variant="elevated" style={styles.clientCard}>
            <VStack space="sm">
              <HStack space="sm" style={styles.clientHeader}>
                <View style={[styles.avatarCircle, { backgroundColor: iconBg }]}>
                  <UserIcon size={24} color="#2383E2" />
                </View>
                <VStack space="2xs" style={styles.flex1}>
                  <Heading size="md">{selectedClient.name}</Heading>
                  <Text size="xs" subtle>
                    Клієнт
                  </Text>
                </VStack>
              </HStack>

              <VStack space="xs" style={styles.contactDetails}>
                <HStack space="xs" style={styles.infoRow}>
                  <Text size="xs" subtle weight="semibold">
                    Телефон:
                  </Text>
                  <Text size="xs">{selectedClient.phone || "Не вказано"}</Text>
                </HStack>
                <HStack space="xs" style={styles.infoRow}>
                  <Text size="xs" subtle weight="semibold">
                    Email:
                  </Text>
                  <Text size="xs">{selectedClient.email || "Не вказано"}</Text>
                </HStack>
              </VStack>

              {/* Communication Action Buttons (like in cases) */}
              <HStack space="xs" style={styles.actionButtonsRow}>
                <Button
                  size="xs"
                  action="primary"
                  style={styles.flex1}
                  onPress={() => {
                    if (onOpenChatWithClient) {
                      onOpenChatWithClient(selectedClient.id);
                    } else {
                      toast.info("Чат", `Відкриття чату з ${selectedClient.name}`);
                    }
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <ChatIcon size={14} color="#FFFFFF" />
                    <ButtonText>Чат</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => {
                    if (!selectedClient.email) {
                      toast.error("Помилка", "Email не вказано");
                      return;
                    }
                    Linking.openURL(`mailto:${selectedClient.email}`).catch(() =>
                      toast.error("Помилка", "Не вдалося відкрити поштовий клієнт")
                    );
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <MailIcon
                      size={14}
                      color={isDark ? "#D4D4D4" : "#37352F"}
                    />
                    <ButtonText>Email</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => {
                    if (!selectedClient.phone) {
                      toast.error("Помилка", "Телефон не вказано");
                      return;
                    }
                    Linking.openURL(`tel:${selectedClient.phone}`).catch(() =>
                      toast.error("Помилка", "Не вдалося здійснити дзвінок")
                    );
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <PhoneIcon
                      size={14}
                      color={isDark ? "#D4D4D4" : "#37352F"}
                    />
                    <ButtonText>Дзвінок</ButtonText>
                  </HStack>
                </Button>
              </HStack>
            </VStack>
          </Card>

          {/* List of client's cases */}
          <VStack space="xs">
            <Heading size="xs" style={styles.sectionTitle}>
              Справи клієнта ({clientCases.length})
            </Heading>

            {clientCases.length === 0 ? (
              <Card variant="elevated">
                <Text size="xs" subtle>
                  У цього клієнта ще немає закріплених справ.
                </Text>
              </Card>
            ) : (
              clientCases.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (onOpenCaseDetail) {
                      onOpenCaseDetail(c.id);
                    }
                  }}
                >
                  <Card variant="elevated" style={styles.caseCard}>
                    <VStack space="xs">
                      <HStack style={styles.justifyBetween}>
                        <Text
                          size="xs"
                          weight="bold"
                          style={{ color: "#2383E2" }}
                        >
                          Справа № {c.caseNumber}
                        </Text>
                        <Badge
                          action={
                            c.status === "В провадженні"
                              ? "info"
                              : c.status === "Завершено"
                              ? "success"
                              : "warning"
                          }
                        >
                          <BadgeText
                            action={
                              c.status === "В провадженні"
                                ? "info"
                                : c.status === "Завершено"
                                ? "success"
                                : "warning"
                            }
                          >
                            {c.status}
                          </BadgeText>
                        </Badge>
                      </HStack>
                      <Text size="sm" weight="semibold">
                        {c.title}
                      </Text>
                      <Text size="2xs" subtle numberOfLines={2}>
                        {c.currentPublicState}
                      </Text>
                    </VStack>
                  </Card>
                </TouchableOpacity>
              ))
            )}
          </VStack>
        </VStack>
      </ScrollView>
    );
  }

  const getClientCasesCount = (client: ClientContact) =>
    cases.filter(
      (c) =>
        c.clientId === client.id ||
        c.clientName.toLowerCase() === client.name.toLowerCase() ||
        (client.activeCaseNumber && c.caseNumber === client.activeCaseNumber)
    ).length;

  const filteredClients = clients.filter((client) => {
    const casesCount = getClientCasesCount(client);
    if (clientFilter === "Зі справами" && casesCount === 0) return false;
    if (clientFilter === "Без справ" && casesCount > 0) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = client.name.toLowerCase().includes(q);
      const matchPhone = client.phone.toLowerCase().includes(q);
      const matchEmail = client.email.toLowerCase().includes(q);
      const matchCase = client.activeCaseNumber.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchEmail && !matchCase) return false;
    }
    return true;
  });

  // LIST VIEW: Unified Base FilterSearchBar + client cards
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      <FilterSearchBar
        summaryLabel={
          clientFilter === "Всі"
            ? `Всі клієнти (${clients.length})`
            : `${clientFilter} (${filteredClients.length})`
        }
        options={[
          { value: "Всі", label: "Всі" },
          { value: "Зі справами", label: "Зі справами" },
          { value: "Без справ", label: "Без справ" },
        ]}
        selectedFilter={clientFilter}
        onSelectFilter={setClientFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Пошук клієнта, телефону, email..."
      />

      <VStack space="sm">
        {filteredClients.length === 0 ? (
          <EmptyState
            icon={<UserIcon size={26} color={isDark ? "#6B6B6B" : "#9B9A97"} />}
            title={
              clients.length === 0
                ? "Список клієнтів порожній"
                : "Клієнтів за цими критеріями не знайдено"
            }
          />
        ) : (
          filteredClients.map((client) => {
            const clientCasesCount = getClientCasesCount(client);
            const initials = getClientInitials(client.name);

            return (
              <TouchableOpacity
                key={client.id}
                activeOpacity={0.7}
                onPress={() => setSelectedClient(client)}
              >
                <Card variant="elevated" style={styles.listItemCard}>
                  <HStack space="md" style={styles.alignCenterY}>
                    <View
                      style={[
                        styles.iosAvatarCircle,
                        { backgroundColor: iosAvatarBg },
                      ]}
                    >
                      {initials ? (
                        <Text
                          size="md"
                          weight="semibold"
                          style={styles.iosAvatarText}
                        >
                          {initials}
                        </Text>
                      ) : (
                        <UserIcon size={22} color="#FFFFFF" />
                      )}
                    </View>
                    <VStack space="2xs" style={styles.flex1}>
                      <Text size="md" weight="bold">
                        {client.name}
                      </Text>
                      <Text size="xs" subtle>
                        {client.phone} • {client.email}
                      </Text>
                      {clientCasesCount > 0 && (
                        <Text size="2xs" subtle style={{ marginTop: 2 }}>
                          Справ у роботі: {clientCasesCount}
                        </Text>
                      )}
                    </VStack>
                  </HStack>
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  listItemCard: {
    padding: 14,
    borderRadius: 8,
  },
  clientCard: {
    padding: 16,
    borderRadius: 8,
  },
  clientHeader: {
    alignItems: "center",
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  iosAvatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  iosAvatarText: {
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  topActionsRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  filterExpandBtn: {
    paddingHorizontal: 2,
    paddingVertical: 6,
  },
  slidingSearchBar: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  circleSearchBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  filterPanelCard: {
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  formButtons: {
    marginTop: 8,
  },
  contactDetails: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(150,150,150,0.15)",
  },
  infoRow: {
    alignItems: "center",
  },
  actionButtonsRow: {
    marginTop: 10,
    width: "100%",
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
  },
  alignCenterY: {
    alignItems: "center",
  },
  flex1: {
    flex: 1,
  },
  sectionTitle: {
    marginTop: 12,
    marginBottom: 4,
  },
  caseCard: {
    padding: 14,
    borderRadius: 8,
    marginBottom: 8,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
  },
});
