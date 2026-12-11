import {
  Avatar,
  Badge,
  BadgeText,
  Card,
  EmptyState,
  HStack,
  SearchInputBar,
  splitFullName,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { UserIcon } from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { CaseItem, ClientContact } from "@/data/mock-data";
import { Check, Scroll } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity } from "react-native";

interface ClientsListScreenProps {
  clients: ClientContact[];
  cases: CaseItem[];
  archivedCases?: CaseItem[];
  onSelectClient: (client: ClientContact) => void;
}

export function ClientsListScreen({
  clients,
  cases,
  archivedCases = [],
  onSelectClient,
}: ClientsListScreenProps) {
  const { isDark, colors } = useBaseTheme();

  const [searchQuery, setSearchQuery] = useState("");

  const getMatchingCasesCount = (list: CaseItem[], client: ClientContact) =>
    list.filter(
      (c) =>
        c.clientId === client.id ||
        c.clientIds.includes(client.id) ||
        c.clientName.toLowerCase() === client.name.toLowerCase() ||
        (client.activeCaseNumber && c.caseNumber === client.activeCaseNumber),
    ).length;

  const filteredClients = clients.filter((client) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = client.name.toLowerCase().includes(q);
      const matchPhone = client.phone.toLowerCase().includes(q);
      const matchEmail = client.email.toLowerCase().includes(q);
      const matchCase = client.activeCaseNumber.toLowerCase().includes(q);
      const matchPrivateLabel = (client.privateLabel ?? "")
        .toLowerCase()
        .includes(q);
      if (
        !matchName &&
        !matchPhone &&
        !matchEmail &&
        !matchCase &&
        !matchPrivateLabel
      ) {
        return false;
      }
    }
    return true;
  });

  const isEmpty = clients.length === 0;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        isEmpty && styles.emptyContainer,
      ]}
    >
      {!isEmpty && (
        <SearchInputBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Пошук клієнта, телефону, email..."
          style={styles.searchBar}
        />
      )}

      <VStack space="sm">
        {isEmpty ? (
          <EmptyState
            image={EMPTY_STATE_IMAGES.clients}
            title="Клієнтів поки немає"
            description="Додайте першого клієнта, щоб вести справи, обмінюватися повідомленнями та виставляти рахунки."
          />
        ) : filteredClients.length === 0 ? (
          <EmptyState
            icon={<UserIcon size={26} color={isDark ? "#6B6B6B" : "#9B9A97"} />}
            title="Клієнтів за цими критеріями не знайдено"
          />
        ) : (
          filteredClients.map((client) => {
            const openCasesCount = getMatchingCasesCount(cases, client);
            const closedCasesCount =
              client.closedCasesCount ??
              getMatchingCasesCount(archivedCases, client);
            const { firstName, lastName } = splitFullName(client.name);

            return (
              <TouchableOpacity
                key={client.id}
                activeOpacity={0.7}
                onPress={() => onSelectClient(client)}
              >
                <Card variant="elevated" style={styles.listItemCard}>
                  <HStack space="md" style={styles.alignCenterY}>
                    <Avatar
                      firstName={firstName}
                      lastName={lastName}
                      size={48}
                      colorIndex={client.avatarColorIndex}
                    />
                    <VStack space="2xs" style={styles.flex1}>
                      <Text size="md" weight="bold" numberOfLines={1}>
                        {client.name}
                      </Text>
                      {client.privateLabel ? (
                        <Text
                          size="xs"
                          subtle
                          numberOfLines={1}
                          style={styles.privateLabel}
                        >
                          {client.privateLabel}
                        </Text>
                      ) : null}
                      {(openCasesCount > 0 || closedCasesCount > 0) && (
                        <HStack space="xs" style={styles.badgesRow}>
                          {openCasesCount > 0 && (
                            <Badge action="info" style={styles.caseBadge}>
                              <Scroll size={12} color={colors.tags.info.text} />
                              <BadgeText
                                action="info"
                                style={styles.caseBadgeText}
                              >
                                {openCasesCount} в роботі
                              </BadgeText>
                            </Badge>
                          )}
                          {closedCasesCount > 0 && (
                            <Badge action="success" style={styles.caseBadge}>
                              <Check
                                size={12}
                                color={colors.tags.success.text}
                              />
                              <BadgeText
                                action="success"
                                style={styles.caseBadgeText}
                              >
                                {closedCasesCount} завершено
                              </BadgeText>
                            </Badge>
                          )}
                        </HStack>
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
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  searchBar: {
    marginBottom: 14,
  },
  listItemCard: {
    padding: 14,
  },
  alignCenterY: {
    alignItems: "center",
  },
  flex1: {
    flex: 1,
  },
  badgesRow: {
    flexWrap: "wrap",
    marginTop: 5,
  },
  caseBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  caseBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  privateLabel: {
    marginTop: -4,
  },
});
