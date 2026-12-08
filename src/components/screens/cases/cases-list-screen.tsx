import {
  Avatar,
  ButtonText,
  Card,
  Heading,
  RelativeTime,
  SearchInputBar,
  SecondaryButton,
  splitFullName,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { BasePalette } from "@/constants/theme";
import { CaseItem } from "@/data/mock-data";
import { Scroll } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

interface CasesListScreenProps {
  cases: CaseItem[];
  archivedCases: CaseItem[];
  isLoadingArchive: boolean;
  onLoadArchivedCases: () => Promise<void>;
  role: "lawyer" | "client" | null;
  onSelectCase: (caseItem: CaseItem) => void;
}

export function CasesListScreen({
  cases,
  archivedCases,
  isLoadingArchive,
  onLoadArchivedCases,
  role,
  onSelectCase,
}: CasesListScreenProps) {
  const { colors } = useBaseTheme();

  const [searchQuery, setSearchQuery] = useState("");
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);

  const matchesSearch = (c: CaseItem) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.caseNumber.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.clientName.toLowerCase().includes(q)
    );
  };

  const openCases = cases.filter(
    (c) => c.status === "Відкрита" && matchesSearch(c),
  );
  const closedCases = archivedCases.filter(
    (c) => c.status === "Закрита" && matchesSearch(c),
  );

  const handleToggleArchive = () => {
    if (isArchiveOpen) {
      setIsArchiveOpen(false);
      return;
    }
    setIsArchiveOpen(true);
    void onLoadArchivedCases();
  };

  const renderCaseCard = (c: CaseItem) => {
    const isArchived = c.status === "Закрита";
    const caseClients =
      c.clients.length > 0
        ? c.clients
        : [
            {
              id: c.clientId,
              name: c.clientName,
              phone: c.clientPhone,
              email: c.clientEmail,
            },
          ];
    const visibleAvatars = caseClients.slice(0, 4);
    const clientNames =
      caseClients.map((cl) => cl.name).join(", ") || c.clientName;

    return (
      <TouchableOpacity
        key={c.id}
        onPress={() => onSelectCase(c)}
        activeOpacity={0.7}
      >
        <Card
          variant="elevated"
          style={[styles.caseCard, isArchived && styles.archivedCard]}
        >
          <VStack space="xs">
            <View style={styles.caseNumberRow}>
              <Scroll size={14} color={BasePalette.dark.accent} />
              <Text
                size="xs"
                weight="semibold"
                style={{ color: BasePalette.dark.accent }}
              >
                № {c.caseNumber}
              </Text>
              <Text style={styles.time} size="xs">
                • Оновлено
              </Text>
              <RelativeTime
                date={c.stateUpdatedAtIso ?? c.stateUpdatedAt}
                prefix=""
                style={styles.time}
                size="xs"
              />
            </View>
            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <Heading size="md">{c.title}</Heading>

            {Boolean(c.currentPublicState) && (
              <Text size="xs" subtle numberOfLines={2} style={styles.stateText}>
                {c.currentPublicState}
              </Text>
            )}

            {role === "lawyer" && (
              <View style={styles.clientsRow}>
                <View style={styles.avatarStack}>
                  {visibleAvatars.map((client, idx) => (
                    <View
                      key={client.id || `${c.id}-client-${idx}`}
                      style={[
                        styles.avatarWrapper,
                        idx > 0 && styles.avatarOverlap,
                        visibleAvatars.length > 1 && {
                          borderColor: colors.card,
                          borderWidth: 2,
                        },
                        { zIndex: visibleAvatars.length - idx },
                      ]}
                    >
                      <Avatar
                        {...splitFullName(client.name)}
                        size={32}
                        colorIndex={client.avatarColorIndex}
                      />
                    </View>
                  ))}
                </View>

                <Text
                  size="xs"
                  weight="medium"
                  numberOfLines={2}
                  style={styles.clientsNamesText}
                >
                  {clientNames}
                </Text>
              </View>
            )}
          </VStack>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <SearchInputBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Пошук за номером, назвою чи клієнтом..."
        style={styles.searchBar}
      />

      <VStack space="md">
        {openCases.length === 0 ? (
          <Card variant="elevated">
            <Text
              size="sm"
              subtle
              style={{ textAlign: "center", paddingVertical: 12 }}
            >
              {searchQuery.trim()
                ? "Відкритих справ за цими критеріями не знайдено."
                : "Відкритих справ поки немає."}
            </Text>
          </Card>
        ) : (
          openCases.map(renderCaseCard)
        )}

        {isArchiveOpen && (
          <VStack space="md" style={styles.archiveSection}>
            <Text size="xs" subtle weight="semibold">
              Архів ({closedCases.length})
            </Text>

            {!isLoadingArchive && closedCases.length === 0 ? (
              <Card variant="elevated">
                <Text
                  size="sm"
                  subtle
                  style={{ textAlign: "center", paddingVertical: 12 }}
                >
                  {searchQuery.trim()
                    ? "Закритих справ за цими критеріями не знайдено."
                    : "Архів порожній."}
                </Text>
              </Card>
            ) : (
              closedCases.map(renderCaseCard)
            )}
          </VStack>
        )}

        <SecondaryButton
          size="md"
          isLoading={isLoadingArchive}
          onPress={handleToggleArchive}
          style={styles.archiveToggleBtn}
        >
          <ButtonText>
            {isArchiveOpen ? "Закрити архів" : "Відкрити архів"}
          </ButtonText>
        </SecondaryButton>
      </VStack>
    </ScrollView>
  );
}

export const styles = StyleSheet.create({
  time: {
    // fontStyle: "italic",
    fontWeight: "bold",
    opacity: 0.35,
  },
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  searchBar: {
    marginBottom: 14,
  },
  caseCard: {
    padding: 16,
  },
  caseNumberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  archivedCard: {
    opacity: 0.75,
  },
  stateText: {
    lineHeight: 18,
    marginBottom: 4,
  },
  clientsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  avatarStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarWrapper: {
    borderRadius: 18,
  },
  avatarOverlap: {
    marginLeft: -10,
  },
  clientsNamesText: {
    flex: 1,
    lineHeight: 17,
  },
  archiveSection: {
    marginTop: 4,
  },
  archiveToggleBtn: {
    width: "100%",
    marginTop: 4,
  },
  divider: {
    height: 1,
    width: "100%",
    opacity: 0.5,
    marginTop: 8,
    marginBottom: 8,
  },
});
