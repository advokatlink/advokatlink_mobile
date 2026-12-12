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
import {
  ChevronDownIcon,
  ChevronUpIcon,
  UserIcon,
} from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { CaseItem, ClientContact } from "@/data/mock-data";
import { Check, Scroll, ShieldOff } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity } from "react-native";

interface ClientsListScreenProps {
  clients: ClientContact[];
  blockedClients?: ClientContact[];
  cases: CaseItem[];
  archivedCases?: CaseItem[];
  onSelectClient: (client: ClientContact) => void;
}

export function ClientsListScreen({
  clients,
  blockedClients = [],
  cases,
  archivedCases = [],
  onSelectClient,
}: ClientsListScreenProps) {
  const { isDark, colors } = useBaseTheme();

  const [searchQuery, setSearchQuery] = useState("");
  const [isBlockedOpen, setIsBlockedOpen] = useState(false);

  const getMatchingCasesCount = (list: CaseItem[], client: ClientContact) =>
    list.filter(
      (c) =>
        c.clientId === client.id ||
        c.clientIds.includes(client.id) ||
        c.clientName.toLowerCase() === client.name.toLowerCase() ||
        (client.activeCaseNumber && c.caseNumber === client.activeCaseNumber),
    ).length;

  const matchesSearch = (client: ClientContact) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      client.name.toLowerCase().includes(q) ||
      client.phone.toLowerCase().includes(q) ||
      client.email.toLowerCase().includes(q) ||
      client.activeCaseNumber.toLowerCase().includes(q) ||
      (client.privateLabel ?? "").toLowerCase().includes(q)
    );
  };

  const filteredClients = clients.filter(matchesSearch);
  const filteredBlockedClients = blockedClients.filter(matchesSearch);

  const hasAnyClients = clients.length > 0 || blockedClients.length > 0;
  const isEmpty = !hasAnyClients;

  const renderClientCard = (client: ClientContact) => {
    const openCasesCount = getMatchingCasesCount(cases, client);
    const closedCasesCount =
      client.closedCasesCount ?? getMatchingCasesCount(archivedCases, client);
    const { firstName, lastName } = splitFullName(client.name);
    const isRestricted = Boolean(client.isAccessRestricted);

    return (
      <TouchableOpacity
        key={client.id}
        activeOpacity={0.7}
        onPress={() => onSelectClient(client)}
      >
        <Card
          variant="elevated"
          style={[
            styles.listItemCard,
            isRestricted && styles.restrictedCard,
          ]}
        >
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
              {(isRestricted || openCasesCount > 0 || closedCasesCount > 0) && (
                <HStack space="xs" style={styles.badgesRow}>
                  {isRestricted && (
                    <Badge action="error" style={styles.caseBadge}>
                      <ShieldOff size={12} color={colors.tags.error.text} />
                      <BadgeText
                        action="error"
                        style={styles.caseBadgeText}
                      >
                        Доступ обмежено
                      </BadgeText>
                    </Badge>
                  )}
                  {openCasesCount > 0 && (
                    <Badge action="info" style={styles.caseBadge}>
                      <Scroll size={12} color={colors.tags.info.text} />
                      <BadgeText action="info" style={styles.caseBadgeText}>
                        {openCasesCount} в роботі
                      </BadgeText>
                    </Badge>
                  )}
                  {closedCasesCount > 0 && (
                    <Badge action="success" style={styles.caseBadge}>
                      <Check size={12} color={colors.tags.success.text} />
                      <BadgeText action="success" style={styles.caseBadgeText}>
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
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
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
          blockedClients.length > 0 ? (
            <Card variant="elevated">
              <Text size="sm" subtle style={styles.emptyCardText}>
                {searchQuery.trim()
                  ? "Активних клієнтів за цими критеріями не знайдено."
                  : "Активних клієнтів поки немає."}
              </Text>
            </Card>
          ) : (
            <EmptyState
              icon={
                <UserIcon size={26} color={isDark ? "#6B6B6B" : "#9B9A97"} />
              }
              title="Клієнтів за цими критеріями не знайдено"
            />
          )
        ) : (
          filteredClients.map(renderClientCard)
        )}

        {blockedClients.length > 0 && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsBlockedOpen((prev) => !prev)}
            style={styles.restrictedToggleRow}
          >
            <HStack space="xs" style={styles.restrictedToggleInner}>
              <Text size="sm" subtle weight="medium">
                {isBlockedOpen
                  ? `Сховати з обмеженим доступом (${blockedClients.length})`
                  : `Показати з обмеженим доступом (${blockedClients.length})`}
              </Text>
              {isBlockedOpen ? (
                <ChevronUpIcon size={16} color={colors.textSecondary} />
              ) : (
                <ChevronDownIcon size={16} color={colors.textSecondary} />
              )}
            </HStack>
          </TouchableOpacity>
        )}

        {isBlockedOpen && blockedClients.length > 0 && (
          <VStack space="sm">
            {filteredBlockedClients.length === 0 ? (
              <Card variant="elevated">
                <Text size="sm" subtle style={styles.emptyCardText}>
                  Клієнтів з обмеженим доступом за цими критеріями не знайдено.
                </Text>
              </Card>
            ) : (
              filteredBlockedClients.map(renderClientCard)
            )}
          </VStack>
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
  restrictedCard: {
    opacity: 0.75,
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
  emptyCardText: {
    textAlign: "center",
    paddingVertical: 12,
  },
  restrictedToggleRow: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  restrictedToggleInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
});
