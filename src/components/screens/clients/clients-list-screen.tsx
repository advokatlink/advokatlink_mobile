import {
  Card,
  EmptyState,
  FilterSearchBar,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import { UserIcon } from "@/components/ui/icons";
import { CaseItem, ClientContact } from "@/data/mock-data";
import React, { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

function getClientInitials(name: string): string {
  const cleaned = name.replace(/[«»"'()]/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

interface ClientsListScreenProps {
  clients: ClientContact[];
  cases: CaseItem[];
  onSelectClient: (client: ClientContact) => void;
}

export function ClientsListScreen({
  clients,
  cases,
  onSelectClient,
}: ClientsListScreenProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  const [clientFilter, setClientFilter] = useState<
    "Всі" | "Зі справами" | "Без справ"
  >("Всі");
  const [searchQuery, setSearchQuery] = useState("");

  const iosAvatarBg = isDark ? "#787774" : "#9B9A97";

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

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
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
                onPress={() => onSelectClient(client)}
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
  alignCenterY: {
    alignItems: "center",
  },
  flex1: {
    flex: 1,
  },
});
