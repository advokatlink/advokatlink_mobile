import { formatTaskDueDate } from "@/components/screens/tasks/task-card-item";
import {
  Card,
  EmptyState,
  HStack,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { CalendarIcon, ClockIcon } from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { CaseItem, HearingItem } from "@/data/mock-data";
import { Building2, MapPin, Scale, Video } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

interface CaseHearingsScreenProps {
  caseItem: CaseItem;
  onSelectHearing: (hearing: HearingItem) => void;
}

export function CaseHearingsScreen({
  caseItem,
  onSelectHearing,
}: CaseHearingsScreenProps) {
  const { colors } = useBaseTheme();
  const isEmpty = caseItem.hearings.length === 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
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
          {caseItem.hearings.map((h) => {
            const isCancelled = h.status === "Скасовано";
            const isOnline = h.format === "В режимі ВКЗ";

            const statusTag =
              h.status === "Заплановано"
                ? colors.tags.info
                : h.status === "Відбулося"
                ? colors.tags.success
                : h.status === "Перенесено"
                ? colors.tags.warning
                : colors.tags.muted;

            const formatTag = isOnline ? colors.tags.info : colors.tags.muted;
            const formattedDate = formatTaskDueDate(h.date);
            const locationText = [h.court, h.room].filter(Boolean).join(" • ");

            return (
              <Pressable key={h.id} onPress={() => onSelectHearing(h)}>
                <Card variant="elevated" style={styles.hearingCard}>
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
                            {h.status}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.pillBadge,
                            { backgroundColor: formatTag.bg },
                          ]}
                        >
                          {isOnline ? (
                            <Video size={12} color={formatTag.text} />
                          ) : (
                            <Building2 size={12} color={formatTag.text} />
                          )}
                          <Text
                            size="xs"
                            weight="semibold"
                            numberOfLines={1}
                            style={{ color: formatTag.text }}
                          >
                            {isOnline ? "ВКЗ" : "Очно"}
                          </Text>
                        </View>
                      </HStack>

                      <Text
                        size="md"
                        weight="semibold"
                        numberOfLines={2}
                        style={styles.hearingTitle}
                      >
                        {h.hearingType || "Судове засідання"}
                      </Text>

                      <HStack space="md" style={styles.scheduleRow}>
                        <HStack space="2xs" style={styles.metaItem}>
                          <CalendarIcon size={13} color={colors.accent} />
                          <Text size="xs" weight="semibold">
                            {formattedDate}
                          </Text>
                        </HStack>

                        {Boolean(h.time) && (
                          <HStack space="2xs" style={styles.metaItem}>
                            <ClockIcon size={13} color={colors.accent} />
                            <Text
                              size="xs"
                              weight="semibold"
                              style={{ color: colors.accent }}
                            >
                              {h.time}
                            </Text>
                          </HStack>
                        )}
                      </HStack>

                      <View
                        style={[
                          styles.divider,
                          { backgroundColor: colors.border },
                        ]}
                      />

                      <VStack space="2xs">
                        {Boolean(locationText) && (
                          <HStack space="2xs" style={styles.metaItem}>
                            <MapPin size={13} color={colors.textTertiary} />
                            <Text
                              size="xs"
                              subtle
                              numberOfLines={1}
                              style={styles.flex1}
                            >
                              {locationText}
                            </Text>
                          </HStack>
                        )}

                        {Boolean(h.judge) && (
                          <HStack space="2xs" style={styles.metaItem}>
                            <Scale size={13} color={colors.textTertiary} />
                            <Text
                              size="xs"
                              subtle
                              numberOfLines={1}
                              style={styles.flex1}
                            >
                              {h.judge}
                            </Text>
                          </HStack>
                        )}
                      </VStack>
                  </View>
                </Card>
              </Pressable>
            );
          })}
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
  hearingCard: {
    padding: 0,
    overflow: "hidden",
    width: "100%",
  },
  cancelledContent: {
    opacity: 0.65,
  },
  cardBody: {
    padding: 14,
    gap: 10,
  },
  topRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pillBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderCurve: "continuous",
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  hearingTitle: {
    lineHeight: 20,
  },
  scheduleRow: {
    alignItems: "center",
    flexWrap: "wrap",
  },
  metaItem: {
    alignItems: "center",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
  },
  flex1: {
    flex: 1,
  },
});
