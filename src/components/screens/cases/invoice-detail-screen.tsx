import {
  Badge,
  BadgeText,
  Box,
  Button,
  ButtonText,
  Card,
  Heading,
  HStack,
  PrimaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseItem, InvoiceItem } from "@/data/mock-data";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

interface InvoiceDetailScreenProps {
  invoice: InvoiceItem;
  caseItem: CaseItem;
}

export function InvoiceDetailScreen({
  invoice,
  caseItem,
}: InvoiceDetailScreenProps) {
  const { markInvoicePaid, cancelInvoice } = useAppData();
  const { isDark, colors } = useBaseTheme();

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="md">
        <Card variant="elevated" style={styles.detailCard}>
          <VStack space="md">
            <HStack style={styles.justifyBetween}>
              <VStack space="2xs">
                <Text size="2xs" subtle weight="semibold">
                  НОМЕР РАХУНКУ
                </Text>
                <Heading size="lg">{invoice.number}</Heading>
              </VStack>

              <Badge
                action={
                  invoice.status === "Сплачено"
                    ? "success"
                    : invoice.status === "Виставлено"
                    ? "info"
                    : invoice.status === "Частково сплачено"
                    ? "warning"
                    : invoice.status === "Скасовано"
                    ? "muted"
                    : "error"
                }
              >
                <BadgeText
                  action={
                    invoice.status === "Сплачено"
                      ? "success"
                      : invoice.status === "Виставлено"
                      ? "info"
                      : invoice.status === "Частково сплачено"
                      ? "warning"
                      : invoice.status === "Скасовано"
                      ? "muted"
                      : "error"
                  }
                >
                  {invoice.status}
                </BadgeText>
              </Badge>
            </HStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                СУМА ДО ОПЛАТИ
              </Text>
              <Heading size="xl" style={{ color: "#2383E2" }}>
                {invoice.amount.toLocaleString()} грн
              </Heading>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ОПИС / ПЕРЕЛІК ПОСЛУГ
              </Text>
              <Text size="sm" weight="medium">
                {invoice.serviceTitle}
              </Text>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <HStack style={styles.justifyBetween}>
              <VStack space="2xs">
                <Text size="2xs" subtle weight="semibold">
                  ДАТА ФОРМУВАННЯ
                </Text>
                <Text size="xs">{invoice.date}</Text>
              </VStack>
              <VStack space="2xs" style={styles.alignEnd}>
                <Text size="2xs" subtle weight="semibold">
                  ГРАНИЧНИЙ ТЕРМІН (DUE DATE)
                </Text>
                <Text size="xs" weight="bold" style={{ color: "#D44C47" }}>
                  {invoice.dueDate}
                </Text>
              </VStack>
            </HStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="xs">
              <Text size="2xs" subtle weight="semibold">
                ПРИВ&apos;ЯЗКА ДО СПРАВИ ТА КЛІЄНТА
              </Text>
              <Text size="xs" weight="semibold">
                {invoice.caseTitle || `Справа № ${caseItem.caseNumber}`}
              </Text>
              <Text size="xs" subtle>
                Клієнт: {invoice.clientName || caseItem.clientName}
              </Text>
            </VStack>

            {Boolean(invoice.iban) && (
              <Box
                style={[
                  styles.vkzBox,
                  { backgroundColor: isDark ? "#202020" : "#F7F6F3" },
                ]}
              >
                <Text size="2xs" subtle weight="semibold">
                  РЕКВІЗИТИ (IBAN):
                </Text>
                <Text size="xs" weight="bold">
                  {invoice.iban}
                </Text>
              </Box>
            )}
          </VStack>
        </Card>

        <HStack space="sm">
          {invoice.status !== "Сплачено" && (
            <PrimaryButton
              size="sm"
              style={styles.flex1}
              onPress={() => {
                markInvoicePaid(invoice.id);
                toast.success("Успіх", "Рахунок відзначено як «Сплачено»!");
              }}
            >
              <ButtonText>Встановити оплачено</ButtonText>
            </PrimaryButton>
          )}

          {invoice.status !== "Скасовано" && (
            <Button
              size="sm"
              variant="outline"
              action="negative"
              style={styles.flex1}
              onPress={() => {
                cancelInvoice(invoice.id);
                toast.info(
                  "Скасовано",
                  "Рахунок переведено у статус скасованих."
                );
              }}
            >
              <ButtonText>Скасувати</ButtonText>
            </Button>
          )}
        </HStack>
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  detailCard: {
    padding: 18,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  divider: {
    height: 1,
    width: "100%",
  },
  alignEnd: {
    alignItems: "flex-end",
  },
  vkzBox: {
    padding: 10,
    borderRadius: 16,
    borderCurve: "continuous",
    marginTop: 4,
  },
  flex1: {
    flex: 1,
  },
});
