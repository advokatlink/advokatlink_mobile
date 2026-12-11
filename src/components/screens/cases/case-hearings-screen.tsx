import {
  Badge,
  BadgeText,
  ButtonIcon,
  ButtonText,
  Card,
  EmptyState,
  HStack,
  SecondaryButton,
  Text,
  VStack,
} from "@/components/ui";
import { CalendarIcon } from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { toast } from "@/context/toast-context";
import { CaseItem, HearingItem } from "@/data/mock-data";
import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity } from "react-native";

interface CaseHearingsScreenProps {
  caseItem: CaseItem;
  onSelectHearing: (hearing: HearingItem) => void;
}

export function CaseHearingsScreen({
  caseItem,
  onSelectHearing,
}: CaseHearingsScreenProps) {
  const handleSyncToCalendar = () => {
    const hearingsCount = caseItem.hearings.length;
    if (hearingsCount === 0) {
      toast.info("Календар", "У цій справі ще немає засідань для експорту.");
      return;
    }
    toast.info(
      "Синхронізація з календарем",
      `Розклад (${hearingsCount} засідань) справи № ${caseItem.caseNumber} успішно експортовано в системний календар телефону!`
    );
  };

  const isEmpty = caseItem.hearings.length === 0;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.container, isEmpty && styles.emptyContainer]}
    >
      {isEmpty ? (
        <EmptyState
          image={EMPTY_STATE_IMAGES.hearings}
          title="Засідань поки не призначено"
          description="Додайте дату, час та суд наступного засідання, щоб тримати розклад під рукою."
        />
      ) : (
        <VStack space="sm">
          <HStack space="xs" style={styles.hearingsHeaderActions}>
            <SecondaryButton
              size="xs"
              style={styles.flex1}
              onPress={handleSyncToCalendar}
            >
              <ButtonIcon as={CalendarIcon} size={14} />
              <ButtonText>Занести в календар</ButtonText>
            </SecondaryButton>
          </HStack>

          {caseItem.hearings.map((h) => (
            <TouchableOpacity
              key={h.id}
              activeOpacity={0.7}
              onPress={() => onSelectHearing(h)}
            >
              <Card variant="elevated" style={styles.itemCard}>
                <VStack space="xs">
                  <HStack space="2xs" style={styles.alignCenter}>
                    <Badge
                      action={
                        h.status === "Заплановано"
                          ? "info"
                          : h.status === "Відбулося"
                          ? "success"
                          : h.status === "Перенесено"
                          ? "warning"
                          : "muted"
                      }
                    >
                      <BadgeText
                        action={
                          h.status === "Заплановано"
                            ? "info"
                            : h.status === "Відбулося"
                            ? "success"
                            : h.status === "Перенесено"
                            ? "warning"
                            : "muted"
                        }
                      >
                        {h.status}
                      </BadgeText>
                    </Badge>
                    <Badge action={h.format === "Очно" ? "muted" : "info"}>
                      <BadgeText
                        action={h.format === "Очно" ? "muted" : "info"}
                      >
                        {h.format}
                      </BadgeText>
                    </Badge>
                  </HStack>

                  <Text size="sm" weight="bold" style={styles.mt1}>
                    {h.hearingType || "Судове засідання"}
                  </Text>

                  <Text
                    size="xs"
                    weight="semibold"
                    style={{ color: "#2383E2" }}
                  >
                    {h.date} • {h.time}
                  </Text>

                  <Text size="xs" subtle>
                    {h.court} • {h.room}
                  </Text>

                  {Boolean(h.judge) && (
                    <Text size="2xs" subtle>
                      Склад суду: {h.judge}
                    </Text>
                  )}
                </VStack>
              </Card>
            </TouchableOpacity>
          ))}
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
  hearingsHeaderActions: {
    marginBottom: 10,
  },
  flex1: {
    flex: 1,
  },
  subScreenCard: {
    padding: 16,
    marginTop: 8,
  },
  itemCard: {
    padding: 16,
    width: "100%",
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  mt1: {
    marginTop: 4,
  },
});
