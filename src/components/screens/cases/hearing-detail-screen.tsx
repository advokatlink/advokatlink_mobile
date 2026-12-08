import {
  Badge,
  BadgeText,
  Box,
  Button,
  ButtonIcon,
  ButtonText,
  Card,
  Heading,
  HStack,
  SecondaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { CalendarIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { HearingItem } from "@/data/mock-data";
import React from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

interface HearingDetailScreenProps {
  caseId: string;
  hearing: HearingItem;
  role: "lawyer" | "client" | null;
  onDeleted: () => void;
}

export function HearingDetailScreen({
  caseId,
  hearing,
  role,
  onDeleted,
}: HearingDetailScreenProps) {
  const { deleteHearingInCase } = useAppData();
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
              <Badge
                action={
                  hearing.status === "Заплановано"
                    ? "info"
                    : hearing.status === "Відбулося"
                    ? "success"
                    : hearing.status === "Перенесено"
                    ? "warning"
                    : "muted"
                }
              >
                <BadgeText
                  action={
                    hearing.status === "Заплановано"
                      ? "info"
                      : hearing.status === "Відбулося"
                      ? "success"
                      : hearing.status === "Перенесено"
                      ? "warning"
                      : "muted"
                  }
                >
                  {hearing.status}
                </BadgeText>
              </Badge>

              <Badge action={hearing.format === "Очно" ? "muted" : "info"}>
                <BadgeText
                  action={hearing.format === "Очно" ? "muted" : "info"}
                >
                  {hearing.format}
                </BadgeText>
              </Badge>
            </HStack>

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ТИП ЗАСІДАННЯ
              </Text>
              <Heading size="md">
                {hearing.hearingType || "Розгляд справи"}
              </Heading>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ДАТА ТА ТОЧНИЙ РОЗКЛАД
              </Text>
              <Text size="sm" weight="bold">
                📅 {hearing.date}
              </Text>
              <Text size="sm" weight="semibold" style={{ color: "#2383E2" }}>
                ⏰ {hearing.time}
              </Text>
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                ЛОКАЦІЯ ТА СУД
              </Text>
              <Text size="sm" weight="semibold">
                {hearing.court}
              </Text>
              {Boolean(hearing.address) && (
                <Text size="xs" subtle>
                  Адреса: {hearing.address}
                </Text>
              )}
              <Text size="xs" subtle>
                {hearing.room}
              </Text>

              {Boolean(hearing.videoConferenceUrl) && (
                <Box
                  style={[
                    styles.vkzBox,
                    { backgroundColor: isDark ? "#202020" : "#E7F3F8" },
                  ]}
                >
                  <Text
                    size="xs"
                    weight="semibold"
                    style={{ color: "#2383E2" }}
                  >
                    Відеоконференція (ВКЗ):
                  </Text>
                  <Text size="2xs" subtle numberOfLines={1}>
                    {hearing.videoConferenceUrl}
                  </Text>
                </Box>
              )}
            </VStack>

            <View
              style={[styles.divider, { backgroundColor: colors.borderStrong }]}
            />

            <VStack space="2xs">
              <Text size="2xs" subtle weight="semibold">
                СКЛАД СУДУ / ІМ&apos;Я СУДДІ
              </Text>
              <Text size="sm" weight="medium">
                {hearing.judge || "Головуючий суддя уточнюється"}
              </Text>
            </VStack>

            <SecondaryButton
              size="sm"
              onPress={() => {
                toast.info(
                  "Календар",
                  `Засідання від ${hearing.date} додано в календар!`
                );
              }}
              style={{ marginTop: 8 }}
            >
              <ButtonIcon as={CalendarIcon} size={16} />
              <ButtonText>Занести в календар</ButtonText>
            </SecondaryButton>

            {role === "lawyer" && (
              <Button
                size="sm"
                variant="outline"
                action="negative"
                onPress={() => {
                  Alert.alert(
                    "Видалити засідання?",
                    "Засідання буде переміщено в архів (Soft Delete).",
                    [
                      { text: "Скасувати", style: "cancel" },
                      {
                        text: "Видалити",
                        style: "destructive",
                        onPress: () => {
                          deleteHearingInCase(caseId, hearing.id);
                          onDeleted();
                          toast.success("Видалено", "Засідання видалено.");
                        },
                      },
                    ]
                  );
                }}
              >
                <ButtonText>Видалити засідання</ButtonText>
              </Button>
            )}
          </VStack>
        </Card>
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
  vkzBox: {
    padding: 10,
    borderRadius: 16,
    borderCurve: "continuous",
    marginTop: 4,
  },
});
