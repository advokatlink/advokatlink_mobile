import {
  Badge,
  BadgeText,
  Box,
  Card,
  Heading,
  HStack,
  SecondaryCircleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  SearchIcon,
  XIcon,
} from "@/components/ui/icons";
import { CaseItem } from "@/data/mock-data";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const CASE_STATUS_FILTERS = [
  "Всі",
  "В провадженні",
  "Зупинено",
  "Завершено",
] as const;

interface CasesListScreenProps {
  cases: CaseItem[];
  role: "lawyer" | "client" | null;
  onSelectCase: (caseItem: CaseItem) => void;
}

export function CasesListScreen({
  cases,
  role,
  onSelectCase,
}: CasesListScreenProps) {
  const { isDark, colors } = useBaseTheme();
  const secondaryCircleIconColor = isDark ? "#FFFFFF" : "#191919";

  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("Всі");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCases = cases.filter((c) => {
    if (statusFilter !== "Всі" && c.status !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNumber = c.caseNumber.toLowerCase().includes(q);
      const matchTitle = c.title.toLowerCase().includes(q);
      const matchClient = c.clientName.toLowerCase().includes(q);
      if (!matchNumber && !matchTitle && !matchClient) return false;
    }
    return true;
  });

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <HStack space="xs" style={[styles.justifyBetween, styles.mb4]}>
        {isSearchOpen ? (
          <HStack
            space="xs"
            style={[
              styles.slidingSearchBar,
              { backgroundColor: colors.inputBg },
            ]}
          >
            <SearchIcon size={16} color={isDark ? "#9B9B9B" : "#787774"} />
            <TextInput
              autoFocus
              placeholder="Пошук за номером, назвою чи клієнтом..."
              placeholderTextColor={isDark ? "#6B6B6B" : "#9B9A97"}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: colors.text }]}
            />
          </HStack>
        ) : (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            style={styles.filterExpandBtn}
          >
            <HStack space="xs" style={styles.alignCenter}>
              <Text size="sm" weight="bold">
                {statusFilter === "Всі"
                  ? `Всі провадження (${cases.length})`
                  : `${statusFilter} (${filteredCases.length})`}
              </Text>
              {isFilterPanelOpen ? (
                <ChevronUpIcon
                  size={18}
                  color={isDark ? "#9B9B9B" : "#787774"}
                />
              ) : (
                <ChevronDownIcon
                  size={18}
                  color={isDark ? "#9B9B9B" : "#787774"}
                />
              )}
            </HStack>
          </TouchableOpacity>
        )}

        <SecondaryCircleButton
          size="md"
          onPress={() => {
            if (isSearchOpen) {
              setSearchQuery("");
              setIsSearchOpen(false);
            } else {
              setIsSearchOpen(true);
            }
          }}
          icon={
            isSearchOpen ? (
              <XIcon size={16} color={secondaryCircleIconColor} />
            ) : (
              <SearchIcon size={16} color={secondaryCircleIconColor} />
            )
          }
        />
      </HStack>

      {isFilterPanelOpen && (
        <View style={styles.filterPanelCard}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            <HStack space="xs">
              {CASE_STATUS_FILTERS.map((st) => {
                const isActive = statusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setStatusFilter(st)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isActive
                          ? isDark
                            ? "#1D282E"
                            : "#E7F3F8"
                          : colors.inputBg,
                        borderColor: isActive ? "#2383E2" : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight={isActive ? "bold" : "normal"}
                      style={{
                        color: isActive
                          ? isDark
                            ? "#529CCA"
                            : "#2383E2"
                          : isDark
                          ? "#9B9B9B"
                          : "#787774",
                      }}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </HStack>
          </ScrollView>
        </View>
      )}

      <VStack space="md">
        {filteredCases.length === 0 ? (
          <Card variant="elevated">
            <Text
              size="sm"
              subtle
              style={{ textAlign: "center", paddingVertical: 12 }}
            >
              Справ за цими критеріями не знайдено.
            </Text>
          </Card>
        ) : (
          filteredCases.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => onSelectCase(c)}
              activeOpacity={0.7}
            >
              <Card variant="elevated" style={styles.caseCard}>
                <VStack space="sm">
                  <HStack style={styles.justifyBetween}>
                    <Badge action="info">
                      <BadgeText action="info">№ {c.caseNumber}</BadgeText>
                    </Badge>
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

                  <Heading size="md">{c.title}</Heading>

                  {role === "lawyer" && (
                    <Text size="xs" weight="medium">
                      Клієнт: {c.clientName}
                    </Text>
                  )}

                  <Box style={styles.stateSnippet}>
                    <Text
                      size="xs"
                      numberOfLines={2}
                      style={styles.stateSnippetText}
                    >
                      «{c.currentPublicState}»
                    </Text>
                  </Box>

                  <HStack style={styles.justifyBetween}>
                    <Text size="2xs" subtle>
                      Оновлено: {c.stateUpdatedAt}
                    </Text>
                  </HStack>
                </VStack>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  mb4: {
    marginBottom: 16,
  },
  slidingSearchBar: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  filterExpandBtn: {
    paddingHorizontal: 2,
    paddingVertical: 6,
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  filterPanelCard: {
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 1,
  },
  caseCard: {
    padding: 16,
  },
  stateSnippet: {
    backgroundColor: "#2383E215",
    padding: 10,
    borderRadius: 16,
    borderCurve: "continuous",
    marginVertical: 4,
  },
  stateSnippetText: {
    lineHeight: 18,
  },
});
