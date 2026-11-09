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
import { ChatIcon, MailIcon, PhoneIcon, UserIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { ClientContact } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

export interface ClientNavState {
  clientName: string | null;
}

interface ClientsScreenProps {
  initialSelectedClientId?: string | null;
  onOpenChatWithClient?: (clientId: string) => void;
  onOpenCaseDetail?: (caseId: string) => void;
  onClientNavChange?: (nav: ClientNavState) => void;
  activeClientNavRef?: React.MutableRefObject<(() => boolean) | null>;
  moreTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

export function ClientsScreen({
  initialSelectedClientId,
  onOpenChatWithClient,
  onOpenCaseDetail,
  onClientNavChange,
  activeClientNavRef,
  moreTriggerRef,
}: ClientsScreenProps) {
  const { clients, cases } = useAppData();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  const [selectedClient, setSelectedClient] = useState<ClientContact | null>(
    () => {
      if (initialSelectedClientId) {
        return clients.find((c) => c.id === initialSelectedClientId) ?? null;
      }
      return null;
    }
  );

  const handleBackToList = useCallback(() => {
    setSelectedClient(null);
    return true;
  }, []);

  // Always sync header state with selectedClient (fixes stale header bug on remount/tab switch)
  useEffect(() => {
    onClientNavChange?.({
      clientName: selectedClient ? selectedClient.name : null,
    });
  }, [selectedClient, onClientNavChange]);

  // Assign back handler to parent ref so AppHeader back button works safely
  useEffect(() => {
    if (activeClientNavRef) {
      activeClientNavRef.current = selectedClient ? handleBackToList : null;
    }
  }, [activeClientNavRef, selectedClient, handleBackToList]);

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
  const iconBg = isDark ? "#1E293B" : "#EFF6FF";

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
      <ScrollView contentContainerStyle={styles.container}>
        {/* Client Contacts Card with quick communication buttons */}
        <VStack space="md">
          <Card variant="elevated" style={styles.clientCard}>
            <VStack space="sm">
              <HStack space="sm" style={styles.clientHeader}>
                <View style={[styles.avatarCircle, { backgroundColor: iconBg }]}>
                  <UserIcon size={24} color="#2563EB" />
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
                      Alert.alert(
                        "Чат",
                        `Відкриття чату з ${selectedClient.name}`
                      );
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
                      Alert.alert("Помилка", "Email не вказано");
                      return;
                    }
                    Linking.openURL(`mailto:${selectedClient.email}`).catch(() =>
                      Alert.alert(
                        "Помилка",
                        "Не вдалося відкрити поштовий клієнт"
                      )
                    );
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <MailIcon
                      size={14}
                      color={isDark ? "#CBD5E1" : "#334155"}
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
                      Alert.alert("Помилка", "Телефон не вказано");
                      return;
                    }
                    Linking.openURL(`tel:${selectedClient.phone}`).catch(() =>
                      Alert.alert("Помилка", "Не вдалося здійснити дзвінок")
                    );
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <PhoneIcon
                      size={14}
                      color={isDark ? "#CBD5E1" : "#334155"}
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
                          style={{ color: "#2563EB" }}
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

  // LIST VIEW: Simple list of client cards
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <VStack space="sm">
        {clients.length === 0 ? (
          <Card variant="elevated">
            <Text size="sm" subtle>
              Список клієнтів порожній.
            </Text>
          </Card>
        ) : (
          clients.map((client) => {
            const clientCasesCount = cases.filter(
              (c) =>
                c.clientId === client.id ||
                c.clientName.toLowerCase() === client.name.toLowerCase() ||
                (client.activeCaseNumber &&
                  c.caseNumber === client.activeCaseNumber)
            ).length;

            return (
              <TouchableOpacity
                key={client.id}
                activeOpacity={0.7}
                onPress={() => setSelectedClient(client)}
              >
                <Card variant="elevated" style={styles.listItemCard}>
                  <HStack space="md" style={styles.alignCenterY}>
                    <View
                      style={[styles.avatarCircle, { backgroundColor: iconBg }]}
                    >
                      <UserIcon size={22} color="#2563EB" />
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
                    <Text size="sm" subtle>
                      ›
                    </Text>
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
    borderRadius: 12,
  },
  clientCard: {
    padding: 16,
    borderRadius: 14,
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
    borderRadius: 12,
    marginBottom: 8,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
  },
});
