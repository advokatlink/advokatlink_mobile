import {
  Badge,
  BadgeText,
  Card,
  EmptyState,
  HStack,
  SecondaryCircleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ReceiptIcon,
  SearchIcon,
  XIcon,
} from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { InvoiceItem } from "@/data/mock-data";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const CASE_INVOICE_FILTERS = [
  "Всі",
  "Виставлено",
  "Сплачено",
  "Частково сплачено",
  "Чернетка",
  "Скасовано",
] as const;

interface CaseInvoicesScreenProps {
  invoices: InvoiceItem[];
  onSelectInvoice: (invoice: InvoiceItem) => void;
}

export function CaseInvoicesScreen({
  invoices,
  onSelectInvoice,
}: CaseInvoicesScreenProps) {
  const { isDark, colors } = useBaseTheme();
  const secondaryCircleIconColor = isDark ? "#FFFFFF" : "#191919";

  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("Всі");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredInvoices = invoices.filter((inv) => {
    if (statusFilter !== "Всі" && inv.status !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = inv.number.toLowerCase().includes(q);
      const matchService = inv.serviceTitle.toLowerCase().includes(q);
      const matchAmount = String(inv.amount).includes(q);
      if (!matchNum && !matchService && !matchAmount) return false;
    }
    return true;
  });

  const isEmpty = invoices.length === 0;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        isEmpty && styles.emptyContainer,
      ]}
    >
      {isEmpty ? (
        <EmptyState
          image={EMPTY_STATE_IMAGES.invoices}
          icon={<ReceiptIcon size={28} color={colors.textTertiary} />}
          title="Рахунків поки немає"
          description="Виставлені рахунки та статуси їх оплати по цій справі з'являтимуться тут."
        />
      ) : (
        <VStack space="sm">
        <HStack space="xs" style={styles.justifyBetween}>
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
                placeholder="Пошук за номером чи послугою..."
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
                <Text size="xs" weight="bold">
                  {statusFilter === "Всі"
                    ? `Всі рахунки (${invoices.length})`
                    : `${statusFilter} (${filteredInvoices.length})`}
                </Text>
                {isFilterPanelOpen ? (
                  <ChevronUpIcon
                    size={16}
                    color={isDark ? "#9B9B9B" : "#787774"}
                  />
                ) : (
                  <ChevronDownIcon
                    size={16}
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
                {CASE_INVOICE_FILTERS.map((st) => {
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
                          borderColor: isActive
                            ? "#2383E2"
                            : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text size="xs" weight={isActive ? "bold" : "normal"}>
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </HStack>
            </ScrollView>
          </View>
        )}

        {filteredInvoices.length === 0 ? (
          <Card variant="elevated" style={styles.subScreenCard}>
            <Text size="xs" subtle>
              Рахунків за цими критеріями не знайдено.
            </Text>
          </Card>
        ) : (
          filteredInvoices.map((inv) => (
            <TouchableOpacity
              key={inv.id}
              activeOpacity={0.7}
              onPress={() => onSelectInvoice(inv)}
            >
              <Card variant="elevated" style={styles.itemCard}>
                <VStack space="xs">
                  <HStack>
                    <Badge
                      action={
                        inv.status === "Сплачено"
                          ? "success"
                          : inv.status === "Виставлено"
                          ? "info"
                          : inv.status === "Частково сплачено"
                          ? "warning"
                          : inv.status === "Скасовано"
                          ? "muted"
                          : "error"
                      }
                    >
                      <BadgeText
                        action={
                          inv.status === "Сплачено"
                            ? "success"
                            : inv.status === "Виставлено"
                            ? "info"
                            : inv.status === "Частково сплачено"
                            ? "warning"
                            : inv.status === "Скасовано"
                            ? "muted"
                            : "error"
                        }
                      >
                        {inv.status}
                      </BadgeText>
                    </Badge>
                  </HStack>

                  <VStack space="2xs" style={styles.mt1}>
                    <Text size="xs" weight="bold">
                      Рахунок № {inv.number}
                    </Text>
                    <Text size="2xs" subtle>
                      {inv.serviceTitle}
                    </Text>
                  </VStack>

                  <Text size="sm" weight="bold" style={styles.mt1}>
                    {inv.amount.toLocaleString()} грн
                  </Text>
                </VStack>
              </Card>
            </TouchableOpacity>
          ))
        )}
        </VStack>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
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
  subScreenCard: {
    padding: 16,
    marginTop: 8,
  },
  itemCard: {
    padding: 16,
    width: "100%",
  },
  mt1: {
    marginTop: 4,
  },
});
