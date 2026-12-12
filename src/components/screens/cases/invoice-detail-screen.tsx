import { formatTaskDueDate } from "@/components/screens/tasks/task-card-item";
import {
  Avatar,
  Card,
  HStack,
  IconButton,
  SectionHeader,
  splitFullName,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { CalendarIcon, ClockIcon } from "@/components/ui/icons";
import { Fonts } from "@/constants/theme";
import { toast } from "@/context/toast-context";
import { CaseItem, InvoiceItem, InvoiceStatus } from "@/data/mock-data";
import * as Clipboard from "expo-clipboard";
import { Check, Copy, ExternalLink, Receipt } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";

function getInvoiceBadgeAction(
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

interface ParsedBankLine {
  label?: string;
  value: string;
}

function parseBankDetailsLines(raw: string): ParsedBankLine[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const colonIdx = line.indexOf(":");
      if (colonIdx > 0 && colonIdx < 24) {
        return {
          label: line.slice(0, colonIdx).trim(),
          value: line.slice(colonIdx + 1).trim(),
        };
      }
      if (index === 0 && /^UA\d/i.test(line.replace(/\s+/g, ""))) {
        return { label: "IBAN", value: line };
      }
      return { value: line };
    });
}

interface ReceiptZigzagDividerProps {
  color: string;
}

function ReceiptZigzagDivider({ color }: ReceiptZigzagDividerProps) {
  const [width, setWidth] = useState(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== width) {
      setWidth(nextWidth);
    }
  };

  const height = 10;
  const topY = 1.5;
  const bottomY = 8.5;
  const toothWidth = 12;

  let pathData = "";
  if (width > 0) {
    const count = Math.max(1, Math.floor(width / toothWidth));
    const step = width / count;
    const segments: string[] = [`M 0 ${bottomY}`];
    for (let i = 0; i < count; i += 1) {
      const peakX = (i + 0.5) * step;
      const valleyX = (i + 1) * step;
      segments.push(`L ${peakX} ${topY}`, `L ${valleyX} ${bottomY}`);
    }
    pathData = segments.join(" ");
  }

  return (
    <View style={styles.zigzagDivider} onLayout={handleLayout}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Path
            d={pathData}
            fill="none"
            stroke={color}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      )}
    </View>
  );
}

interface InvoiceDetailScreenProps {
  invoice: InvoiceItem;
  caseItem: CaseItem;
}

export function InvoiceDetailScreen({
  invoice,
  caseItem,
}: InvoiceDetailScreenProps) {
  const { colors } = useBaseTheme();
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleCopyBankLine = async (value: string, index: number) => {
    try {
      await Clipboard.setStringAsync(value);
      setCopiedIndex(index);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopiedIndex((current) => (current === index ? null : current));
      }, 2000);
    } catch {
      toast.error("Помилка", "Не вдалося скопіювати реквізит.");
    }
  };

  const handleOpenPaymentLink = async () => {
    if (!invoice.paymentLink) return;
    try {
      const url = invoice.paymentLink.trim();
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        toast.error("Помилка", "Не вдалося відкрити посилання на оплату.");
      }
    } catch {
      toast.error("Помилка", "Не вдалося відкрити посилання на оплату.");
    }
  };

  const statusKey = getInvoiceBadgeAction(invoice.status);
  const statusTag = colors.tags[statusKey];
  const isOverdue = invoice.status === "Прострочено";
  const isCancelled = invoice.status === "Скасовано";
  const paidAmount = invoice.paidAmount ?? 0;
  const isPartiallyPaid =
    invoice.status === "Частково сплачено" && paidAmount > 0;
  const remainingAmount = Math.max(0, invoice.amount - paidAmount);
  const progressPct =
    invoice.amount > 0
      ? Math.min(100, Math.round((paidAmount / invoice.amount) * 100))
      : 0;

  const clientDisplayName = invoice.clientName || caseItem.clientName;
  const matchedClient = caseItem.clients.find(
    (c) => c.id === invoice.clientId || c.name === clientDisplayName,
  );
  const bankLines = invoice.iban ? parseBankDetailsLines(invoice.iban) : [];

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {/* 1. STATUS & INVOICE NUMBER */}
      <HStack style={styles.topRow}>
        <View style={[styles.pillBadge, { backgroundColor: statusTag.bg }]}>
          <View
            style={[styles.statusDot, { backgroundColor: statusTag.text }]}
          />
          <Text size="xs" weight="semibold" style={{ color: statusTag.text }}>
            {invoice.status}
          </Text>
        </View>

        <View
          style={[styles.numberPill, { backgroundColor: colors.bgSecondary }]}
        >
          <Receipt size={12} color={colors.textSecondary} />
          <Text size="xs" subtle weight="medium">
            № {invoice.number}
          </Text>
        </View>
      </HStack>

      {/* 2. HERO AMOUNT & SERVICE */}
      <VStack space="xs" style={styles.heroBlock}>
        <Text
          style={[
            styles.heroAmount,
            {
              color: isCancelled ? colors.textTertiary : colors.text,
            },
          ]}
        >
          {invoice.amount.toLocaleString()} грн
        </Text>
        <Text size="lg" weight="medium" style={styles.heroService}>
          {invoice.serviceTitle}
        </Text>
      </VStack>

      <HStack space="md" style={styles.infoRow}>
        <VStack space="2xs" style={styles.flex1}>
          {Boolean(caseItem.caseNumber) && (
            <Text size="xs" subtle>
              Справа № {caseItem.caseNumber}
            </Text>
          )}

          <Text size="sm" weight="semibold" numberOfLines={2}>
            {caseItem.title || invoice.caseTitle}
          </Text>
        </VStack>
      </HStack>

      {/* 3. PARTIAL PAYMENT BREAKDOWN */}
      {isPartiallyPaid && (
        <Card variant="elevated" style={styles.partialCard}>
          <VStack space="sm">
            <HStack style={styles.justifyBetween}>
              <Text size="xs" subtle weight="medium">
                Прогрес оплати
              </Text>
              <Text
                size="xs"
                weight="bold"
                style={{ color: colors.tags.success.text }}
              >
                {progressPct}%
              </Text>
            </HStack>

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

            <HStack style={styles.partialColumns}>
              <VStack space="2xs" style={styles.flex1}>
                <Text size="2xs" subtle>
                  Сплачено
                </Text>
                <Text
                  size="md"
                  weight="bold"
                  style={{ color: colors.tags.success.text }}
                >
                  {paidAmount.toLocaleString()} грн
                </Text>
              </VStack>

              <View
                style={[
                  styles.verticalDivider,
                  { backgroundColor: colors.border },
                ]}
              />

              <VStack space="2xs" style={[styles.flex1, styles.alignEnd]}>
                <Text size="2xs" subtle>
                  Залишок до сплати
                </Text>
                <Text
                  size="md"
                  weight="bold"
                  style={{ color: colors.tags.warning.text }}
                >
                  {remainingAmount.toLocaleString()} грн
                </Text>
              </VStack>
            </HStack>
          </VStack>
        </Card>
      )}

      {/* 4. DATES GRID */}
      <HStack space="sm" style={styles.datesRow}>
        <Card variant="elevated" style={styles.dateCard}>
          <VStack space="2xs">
            <HStack space="2xs" style={styles.alignCenter}>
              <CalendarIcon size={13} color={colors.textTertiary} />
              <Text size="2xs" subtle weight="medium">
                Виставлено
              </Text>
            </HStack>
            <Text size="sm" weight="semibold">
              {invoice.date ? formatTaskDueDate(invoice.date) : "—"}
            </Text>
          </VStack>
        </Card>

        <Card variant="elevated" style={styles.dateCard}>
          <VStack space="2xs">
            <HStack space="2xs" style={styles.alignCenter}>
              <ClockIcon
                size={13}
                color={isOverdue ? colors.tags.error.text : colors.accent}
              />
              <Text size="2xs" subtle weight="medium">
                Сплатити до
              </Text>
            </HStack>
            <Text
              size="sm"
              weight="semibold"
              style={isOverdue ? { color: colors.tags.error.text } : undefined}
            >
              {invoice.dueDate ? formatTaskDueDate(invoice.dueDate) : "—"}
            </Text>
          </VStack>
        </Card>
      </HStack>

      {/* 5. CASE & CLIENT */}
      <VStack space="sm" style={styles.section}>
        <SectionHeader title="Платник" />

        <VStack space="md">
          <HStack space="md" style={styles.infoRow}>
            <Avatar
              {...splitFullName(clientDisplayName)}
              size={40}
              colorIndex={matchedClient?.avatarColorIndex}
            />

            <VStack space="2xs" style={styles.flex1}>
              <Text size="2xs" subtle>
                Клієнт (платник)
              </Text>
              <Text size="sm" weight="semibold" numberOfLines={2}>
                {clientDisplayName}
              </Text>
            </VStack>
          </HStack>
        </VStack>
      </VStack>

      <ReceiptZigzagDivider color={colors.borderStrong} />

      {/* 6. BANK DETAILS & PAYMENT LINK */}
      {(bankLines.length > 0 || Boolean(invoice.paymentLink)) && (
        <VStack space="sm" style={styles.section}>
          {/* <View
              style={[styles.divider, { backgroundColor: colors.border }]}
            /> */}

          <SectionHeader title="Реквізити для оплати" />

          {bankLines.length > 0 && (
            <VStack space="md">
              {bankLines.map((line, idx) => {
                const isCopied = copiedIndex === idx;
                return (
                  <HStack
                    key={`${line.label ?? "line"}-${idx}`}
                    space="sm"
                    style={styles.bankFieldRow}
                  >
                    <VStack space="2xs" style={styles.flex1}>
                      {Boolean(line.label) && (
                        <Text size="xs" subtle weight="medium">
                          {line.label}
                        </Text>
                      )}
                      <Text
                        weight={idx === 0 ? "bold" : "medium"}
                        selectable
                        style={styles.bankFieldValue}
                      >
                        {line.value}
                      </Text>
                    </VStack>

                    <HStack space="xs" style={styles.copyAction}>
                      {isCopied && (
                        <Text size="xs" subtle style={{ opacity: 0.5 }}>
                          Скопійовано
                        </Text>
                      )}
                      <IconButton
                        variant="subtle"
                        size="md"
                        accessibilityLabel={
                          line.label
                            ? `Скопіювати ${line.label}`
                            : "Скопіювати реквізит"
                        }
                        onPress={() => handleCopyBankLine(line.value, idx)}
                        icon={
                          isCopied ? (
                            <Check size={16} color={colors.tags.success.text} />
                          ) : (
                            <Copy size={16} color={colors.textSecondary} />
                          )
                        }
                      />
                    </HStack>
                  </HStack>
                );
              })}
            </VStack>
          )}

          {Boolean(invoice.paymentLink) && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleOpenPaymentLink}
              style={styles.paymentLinkRow}
            >
              <HStack space="md" style={styles.infoRow}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.tags.success.bg },
                  ]}
                >
                  <ExternalLink size={18} color={colors.tags.success.text} />
                </View>
                <VStack space="2xs" style={styles.flex1}>
                  <Text
                    size="sm"
                    weight="semibold"
                    style={{ color: colors.accent }}
                  >
                    Посилання на оплату
                  </Text>
                  <Text size="xs" subtle numberOfLines={1}>
                    {invoice.paymentLink}
                  </Text>
                </VStack>
              </HStack>
            </TouchableOpacity>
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
    gap: 16,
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
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  numberPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroBlock: {
    paddingTop: 2,
    paddingBottom: 0,
  },
  heroAmount: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  heroService: {
    lineHeight: 22,
  },
  partialCard: {
    padding: 16,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    width: "100%",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  partialColumns: {
    alignItems: "center",
    width: "100%",
    paddingTop: 4,
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
    marginHorizontal: 12,
  },
  datesRow: {
    width: "100%",
  },
  dateCard: {
    flex: 1,
    padding: 14,
  },
  section: {
    marginTop: 12,
    marginBottom: 12,
    gap: 12,
  },
  paymentLinkRow: {
    paddingTop: 4,
  },
  infoRow: {
    alignItems: "center",
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
  },
  zigzagDivider: {
    width: "100%",
    height: 10,
    marginVertical: 4,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  alignCenter: {
    alignItems: "center",
  },
  alignEnd: {
    alignItems: "flex-end",
  },
  flex1: {
    flex: 1,
  },
  bankFieldRow: {
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  copyAction: {
    alignItems: "center",
    flexShrink: 0,
  },
  bankFieldValue: {
    fontFamily: Fonts.mono,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.2,
  },
});
