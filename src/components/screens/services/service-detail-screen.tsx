import {
  Badge,
  BadgeText,
  ButtonText,
  Card,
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
import { Alert, ScrollView, StyleSheet, View } from "react-native";

interface ServiceDetailScreenProps {
  service: ServiceItem;
  role: "lawyer" | "client" | null;
  onOpenChatWithService?: (serviceTitle: string) => void;
}

export function ServiceDetailScreen({
  service,
  role,
  onOpenChatWithService,
}: ServiceDetailScreenProps) {
  const { colors } = useBaseTheme();

  const handleOrderService = () => {
    Alert.alert(
      "Замовлення послуги",
      `Бажаєте надіслати запит адвокату на послугу: «${service.title}» (${service.price.toLocaleString()} грн)?`,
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
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="md">
        <Card variant="elevated" style={styles.detailCard}>
          <VStack space="md">
            <HStack style={styles.justifyBetween}>
              <Badge action="info">
                <BadgeText action="info">{service.category}</BadgeText>
              </Badge>
            </HStack>

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                НАЗВА ПОСЛУГИ
              </Text>
              <Heading size="lg">{service.title}</Heading>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ВАРТІСТЬ ПОСЛУГИ
              </Text>
              <Heading size="xl" style={styles.priceText}>
                {service.priceNote ?? `${service.price.toLocaleString()} грн`}
              </Heading>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ДЕТАЛЬНИЙ ОПИС
              </Text>
              <Text size="sm" style={styles.descText}>
                {service.description}
              </Text>
            </VStack>
          </VStack>
        </Card>

        {role === "client" && (
          <PrimaryButton size="md" onPress={handleOrderService}>
            <ButtonText>Замовити послугу</ButtonText>
          </PrimaryButton>
        )}
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  detailCard: {
    padding: 18,
  },
  divider: {
    height: 1,
    width: "100%",
  },
  priceText: {
    color: "#2383E2",
  },
  descText: {
    lineHeight: 20,
  },
});
