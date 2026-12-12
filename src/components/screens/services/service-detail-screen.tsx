import {
  Badge,
  BadgeText,
  ButtonText,
  Heading,
  HStack,
  PrimaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { toast } from "@/context/toast-context";
import { ServiceItem } from "@/data/mock-data";
import React from "react";
import { Alert, ScrollView, StyleSheet } from "react-native";

interface ServiceDetailScreenProps {
  service: ServiceItem;
  role: "lawyer" | "client" | null;
  onOpenChatWithService?: (serviceTitle: string) => void;
}

const SERVICE_CATEGORY_BADGE_ACTION: Record<
  string,
  "info" | "purple" | "warning" | "error"
> = {
  "Судовий процес": "purple",
  Консультації: "info",
  Документи: "warning",
  "Слідчі дії": "error",
};

export function ServiceDetailScreen({
  service,
  role,
  onOpenChatWithService,
}: ServiceDetailScreenProps) {
  const { colors } = useBaseTheme();
  const categoryBadgeAction =
    SERVICE_CATEGORY_BADGE_ACTION[service.category] ?? "info";

  const handleOrderService = () => {
    const priceSuffix =
      service.price > 0 ? ` (${service.price.toLocaleString()} грн)` : "";
    Alert.alert(
      "Замовлення послуги",
      `Бажаєте надіслати запит адвокату на послугу: «${service.title}»${priceSuffix}?`,
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Перейти в чат",
          onPress: () => {
            if (onOpenChatWithService) {
              onOpenChatWithService(service.title);
            } else {
              toast.success(
                "Запит надіслано",
                "Адвокат зв’яжеться з вами найближчим часом."
              );
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {/* 1. Категорія та Заголовок */}
      <VStack space="xs" style={styles.headerSection}>
        <HStack space="xs" style={styles.categoryRow}>
          <Badge action={categoryBadgeAction} style={styles.categoryBadge}>
            <BadgeText
              action={categoryBadgeAction}
              style={styles.categoryBadgeText}
            >
              {service.category}
            </BadgeText>
          </Badge>
        </HStack>

        <Heading size="xl">{service.title}</Heading>
      </VStack>

      {/* 2. Опис */}
      <VStack space="xs" style={styles.section}>
        <Text size="xs" style={{ color: colors.textTertiary }}>
          Опис
        </Text>
        <Text size="sm" style={styles.descText}>
          {service.description}
        </Text>
      </VStack>

      {/* 3. Ціна */}
      <VStack space="xs" style={styles.priceSection}>
        <Text size="xs" style={{ color: colors.textTertiary }}>
          Вартість
        </Text>
        <Heading size="xl" style={{ color: colors.accent }}>
          {service.price > 0 ? `${service.price.toLocaleString()} грн` : "—"}
        </Heading>
        {Boolean(service.priceNote?.trim()) && (
          <Text size="xs" subtle>
            {service.priceNote}
          </Text>
        )}
      </VStack>

      {role === "client" && (
        <PrimaryButton
          size="md"
          onPress={handleOrderService}
          style={styles.orderButton}
        >
          <ButtonText>Замовити послугу</ButtonText>
        </PrimaryButton>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  headerSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  categoryRow: {
    flexWrap: "wrap",
    marginBottom: 4,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  section: {
    marginBottom: 24,
  },
  descText: {
    lineHeight: 22,
    fontWeight: "500",
  },
  priceSection: {
    marginBottom: 24,
  },
  orderButton: {
    marginTop: 4,
  },
});
