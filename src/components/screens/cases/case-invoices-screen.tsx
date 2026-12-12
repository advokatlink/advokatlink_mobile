import { formatTaskDueDate } from "@/components/screens/tasks/task-card-item";
import {
  Card,
  Chip,
  EmptyState,
  HStack,
  SearchInputBar,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { CalendarIcon, UserIcon } from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { InvoiceItem, InvoiceStatus } from "@/data/mock-data";
import { ChevronRight } from "lucide-react-native";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

const CASE_INVOICE_FILTERS = [
  "Всі",
  "Виставлено",
  "Сплачено",
  "Частково сплачено",
  "Прострочено",
  "Скасовано",
] as const;

function getInvoiceStatusKey(
  status: InvoiceStatus,
): "success" | "info" | "warning" | "muted" | "error" {
  switch (status) {
    case "Сплачено":
      return "success";
    case "Виставлено":
      return "info";
    case "Частково сплачено":
      return "warning";
    case "Скасовано":
      return "muted";
    case "Прострочено":
      return "error";
  }
}

interface CaseInvoicesScreenProps {
  invoices: InvoiceItem[];
  onSelectInvoice: (invoice: InvoiceItem) => void;
}

export function CaseInvoicesScreen({
  invoices,
  onSelectInvoice,
}: CaseInvoicesScreenProps) {
  const { colors } = useBaseTheme();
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
      const matchClient = inv.clientName.toLowerCase().includes(q);
      if (!matchNum && !matchService && !matchAmount && !matchClient) {
        return false;
      }
    }
    return true;
  });

  const isEmpty = invoices.length === 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        isEmpty && styles.emptyContainer,
      ]}
    >
      {isEmpty ? (
        <EmptyState
          image={EMPTY_STATE_IMAGES.invoices}
          title="Рахунків поки немає"
          description="Виставлені рахунки та статуси їх оплати по цій справі з'являтимуться тут."
        />
      ) : (
        <VStack space="sm">
          <SearchInputBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Пошук за номером, послугою чи клієнтом..."
          />

          <ScrollView
            keyboardShouldPersistTaps="handled"
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}
          >
            {CASE_INVOICE_FILTERS.map((st) => (
              <Chip
                key={st}
                label={st}
                count={st === "Всі" ? invoices.length : undefined}
                selected={statusFilter === st}
                onPress={() => setStatusFilter(st)}
              />
            ))}
          </ScrollView>

          {filteredInvoices.length === 0 ? (
            <Card variant="elevated" style={styles.subScreenCard}>
              <Text size="xs" subtle>
                Рахунків за цими критеріями не знайдено.
              </Text>
            </Card>
          ) : (
            filteredInvoices.map((inv) => {
              const statusTag = colors.tags[getInvoiceStatusKey(inv.status)];
              const isCancelled = inv.status === "Скасовано";
              const isOverdue = inv.status === "Прострочено";
              const paidAmount = inv.paidAmount ?? 0;
              const isPartiallyPaid =
                inv.status === "Частково сплачено" && paidAmount > 0;
              const remainingAmount = Math.max(0, inv.amount - paidAmount);
              const progressPct =
                inv.amount > 0
                  ? Math.min(100, Math.round((paidAmount / inv.amount) * 100))
                  : 0;
              const dateLabel = inv.dueDate
                ? `До ${formatTaskDueDate(inv.dueDate)}`
                : inv.date
                  ? `Від ${formatTaskDueDate(inv.date)}`
                  : "";

              return (
                <Pressable
                  key={inv.id}
                  onPress={() => onSelectInvoice(inv)}
                  style={({ pressed }) => [pressed && styles.pressedCard]}
                >
                  <Card variant="elevated" style={styles.itemCard}>
                    <View
                      style={[
                        styles.cardBody,
                        isCancelled && styles.cancelledContent,
                      ]}
                    >
                      <HStack style={styles.topRow}>
                        <View
                          style={[
                            styles.pillBadge,
                            { backgroundColor: statusTag.bg },
                          ]}
                        >
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: statusTag.text },
                            ]}
                          />
                          <Text
                            size="xs"
                            weight="semibold"
                            numberOfLines={1}
                            style={{ color: statusTag.text }}
                          >
                            {inv.status}
                          </Text>
                        </View>

                        <Text size="xs" subtle weight="medium" numberOfLines={1}>
                          № {inv.number}
                        </Text>
                      </HStack>

                      <VStack space="2xs" style={styles.mainBlock}>
                        <Text
                          size="md"
                          weight="semibold"
                          numberOfLines={2}
                          style={styles.serviceTitle}
                        >
                          {inv.serviceTitle}
                        </Text>

                        <Text
                          size="lg"
                          weight="bold"
                          style={[
                            styles.amountText,
                            isCancelled && { color: colors.textTertiary },
                          ]}
                        >
                          {inv.amount.toLocaleString()} грн
                        </Text>
                      </VStack>

                      {isPartiallyPaid && (
                        <VStack space="2xs" style={styles.partialBlock}>
                          <View
                            style={[
                              styles.progressTrack,
                              { backgroundColor: colors.bgTertiary },
                            ]}
                          >
                            <View
                              style={[
                                styles.progressFill,
                                {
                                  width: `${progressPct}%`,
                                  backgroundColor: colors.tags.success.text,
                                },
                              ]}
                            />
                          </View>
                          <HStack style={styles.justifyBetween}>
                            <Text
                              size="2xs"
                              weight="semibold"
                              style={{ color: colors.tags.success.text }}
                            >
                              Сплачено: {paidAmount.toLocaleString()} грн
                            </Text>
                            <Text
                              size="2xs"
                              weight="semibold"
                              style={{ color: colors.tags.warning.text }}
                            >
                              Залишок: {remainingAmount.toLocaleString()} грн
                            </Text>
                          </HStack>
                        </VStack>
                      )}

                      <View
                        style={[
                          styles.divider,
                          { backgroundColor: colors.border },
                        ]}
                      />

                      <HStack style={styles.footerRow}>
                        <HStack space="md" style={styles.footerMeta}>
                          {Boolean(dateLabel) && (
                            <HStack space="2xs" style={styles.metaItem}>
                              <CalendarIcon
                                size={13}
                                color={
                                  isOverdue
                                    ? colors.tags.error.text
                                    : colors.textTertiary
                                }
                              />
                              <Text
                                size="xs"
                                subtle={!isOverdue}
                                weight={isOverdue ? "semibold" : "normal"}
                                style={
                                  isOverdue
                                    ? { color: colors.tags.error.text }
                                    : undefined
                                }
                              >
                                {dateLabel}
                              </Text>
                            </HStack>
                          )}

                          {Boolean(inv.clientName) && (
                            <HStack
                              space="2xs"
                              style={[styles.metaItem, styles.clientMeta]}
                            >
                              <UserIcon size={13} color={colors.textTertiary} />
                              <Text
                                size="xs"
                                subtle
                                numberOfLines={1}
                                style={styles.flexShrink}
                              >
                                {inv.clientName}
                              </Text>
                            </HStack>
                          )}
                        </HStack>

                        <ChevronRight
                          size={16}
                          color={colors.textTertiary}
                          strokeWidth={1.75}
                        />
                      </HStack>
                    </View>
                  </Card>
                </Pressable>
              );
            })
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
  filterScroll: {
    marginBottom: 4,
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
  },
  subScreenCard: {
    padding: 16,
    marginTop: 8,
  },
  pressedCard: {
    opacity: 0.85,
  },
  itemCard: {
    padding: 16,
    width: "100%",
  },
  cardBody: {
    gap: 10,
  },
  cancelledContent: {
    opacity: 0.65,
  },
  topRow: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    gap: 8,
  },
  pillBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  mainBlock: {
    gap: 4,
  },
  serviceTitle: {
    lineHeight: 21,
  },
  amountText: {
    letterSpacing: -0.3,
  },
  partialBlock: {
    gap: 6,
    marginTop: 2,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    width: "100%",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
  },
  footerRow: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    gap: 8,
  },
  footerMeta: {
    flex: 1,
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  metaItem: {
    alignItems: "center",
  },
  clientMeta: {
    flexShrink: 1,
  },
  flexShrink: {
    flexShrink: 1,
  },
});
