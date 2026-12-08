import {
  Badge,
  BadgeText,
  ButtonIcon,
  ButtonText,
  Card,
  Heading,
  HStack,
  PrimaryButton,
  SecondaryButton,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import { ChatIcon, MailIcon, PhoneIcon, UserIcon } from "@/components/ui/icons";
import { toast } from "@/context/toast-context";
import { CaseItem, ClientContact } from "@/data/mock-data";
import React from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

interface ClientDetailScreenProps {
  client: ClientContact;
  cases: CaseItem[];
  onOpenChatWithClient?: (clientId: string) => void;
  onOpenCaseDetail?: (caseId: string) => void;
}

export function ClientDetailScreen({
  client,
  cases,
  onOpenChatWithClient,
  onOpenCaseDetail,
}: ClientDetailScreenProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const iconBg = isDark ? "#202020" : "#E7F3F8";

  const clientCases = cases.filter(
    (c) =>
      c.clientId === client.id ||
      c.clientName.toLowerCase() === client.name.toLowerCase() ||
      (client.activeCaseNumber && c.caseNumber === client.activeCaseNumber)
  );

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="md">
        <Card variant="elevated" style={styles.clientCard}>
          <VStack space="sm">
            <HStack space="sm" style={styles.clientHeader}>
              <View style={[styles.avatarCircle, { backgroundColor: iconBg }]}>
                <UserIcon size={24} color="#2383E2" />
              </View>
              <VStack space="2xs" style={styles.flex1}>
                <Heading size="md">{client.name}</Heading>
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
                <Text size="xs">{client.phone || "Не вказано"}</Text>
              </HStack>
              <HStack space="xs" style={styles.infoRow}>
                <Text size="xs" subtle weight="semibold">
                  Email:
                </Text>
                <Text size="xs">{client.email || "Не вказано"}</Text>
              </HStack>
            </VStack>

            <HStack space="xs" style={styles.actionButtonsRow}>
              <PrimaryButton
                size="xs"
                style={styles.flex1}
                onPress={() => {
                  if (onOpenChatWithClient) {
                    onOpenChatWithClient(client.id);
                  } else {
                    toast.info("Чат", `Відкриття чату з ${client.name}`);
                  }
                }}
              >
                <ButtonIcon as={ChatIcon} size={14} />
                <ButtonText>Чат</ButtonText>
              </PrimaryButton>

              <SecondaryButton
                size="xs"
                style={styles.flex1}
                onPress={() => {
                  if (!client.email) {
                    toast.error("Помилка", "Email не вказано");
                    return;
                  }
                  Linking.openURL(`mailto:${client.email}`).catch(() =>
                    toast.error("Помилка", "Не вдалося відкрити поштовий клієнт")
                  );
                }}
              >
                <ButtonIcon as={MailIcon} size={14} />
                <ButtonText>Email</ButtonText>
              </SecondaryButton>

              <SecondaryButton
                size="xs"
                style={styles.flex1}
                onPress={() => {
                  if (!client.phone) {
                    toast.error("Помилка", "Телефон не вказано");
                    return;
                  }
                  Linking.openURL(`tel:${client.phone}`).catch(() =>
                    toast.error("Помилка", "Не вдалося здійснити дзвінок")
                  );
                }}
              >
                <ButtonIcon as={PhoneIcon} size={14} />
                <ButtonText>Дзвінок</ButtonText>
              </SecondaryButton>
            </HStack>
          </VStack>
        </Card>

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

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  clientCard: {
    padding: 16,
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
  flex1: {
    flex: 1,
  },
  sectionTitle: {
    marginTop: 12,
    marginBottom: 4,
  },
  caseCard: {
    padding: 14,
    marginBottom: 8,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
  },
});
