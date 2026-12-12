import { formatTaskDueDate } from "@/components/screens/tasks/task-card-item";
import {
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
import { CalendarIcon, ClockIcon } from "@/components/ui/icons";
import { toast } from "@/context/toast-context";
import { HearingItem } from "@/data/mock-data";
import { exportHearingsToDeviceCalendar } from "@/utils/calendar";
import {
  Building2,
  ExternalLink,
  MapPin,
  Scale,
  Video,
} from "lucide-react-native";
import React from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

interface HearingDetailScreenProps {
  hearing: HearingItem;
}

export function HearingDetailScreen({ hearing }: HearingDetailScreenProps) {
  const { colors } = useBaseTheme();

  const statusTag =
    hearing.status === "Заплановано"
      ? colors.tags.info
      : hearing.status === "Відбулося"
      ? colors.tags.success
      : hearing.status === "Перенесено"
      ? colors.tags.warning
      : colors.tags.muted;

  const isOnline = hearing.format === "В режимі ВКЗ";
  const formatTag = isOnline ? colors.tags.info : colors.tags.muted;

  const formattedDate = formatTaskDueDate(hearing.date);

  const handleOpenVkz = async () => {
    if (!hearing.videoConferenceUrl) return;
    try {
      const url = hearing.videoConferenceUrl.trim();
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        toast.error("Помилка", "Не вдалося відкрити посилання на ВКЗ.");
      }
    } catch {
      toast.error("Помилка", "Не вдалося відкрити посилання на ВКЗ.");
    }
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {/* 1. BADGES ROW */}
      <View style={styles.badgesRow}>
        <View style={[styles.pillBadge, { backgroundColor: statusTag.bg }]}>
          <View
            style={[styles.statusDot, { backgroundColor: statusTag.text }]}
          />
          <Text size="xs" weight="semibold" style={{ color: statusTag.text }}>
            {hearing.status}
          </Text>
        </View>

        <View style={[styles.pillBadge, { backgroundColor: formatTag.bg }]}>
          {isOnline ? (
            <Video size={13} color={formatTag.text} />
          ) : (
            <Building2 size={13} color={formatTag.text} />
          )}
          <Text size="xs" weight="semibold" style={{ color: formatTag.text }}>
            {hearing.format}
          </Text>
        </View>
      </View>

      {/* 2. TITLE & SCHEDULE */}
      <VStack space="xs" style={styles.titleBlock}>
        <Heading size="lg" style={styles.titleHeading}>
          {hearing.hearingType || "Судове засідання"}
        </Heading>

        <HStack space="md" style={styles.scheduleRow}>
          <HStack space="2xs" style={styles.alignCenter}>
            <CalendarIcon size={14} color={colors.accent} />
            <Text size="sm" weight="semibold" style={{ color: colors.text }}>
              {formattedDate}
            </Text>
          </HStack>

          {Boolean(hearing.time) && (
            <HStack space="2xs" style={styles.alignCenter}>
              <ClockIcon size={14} color={colors.accent} />
              <Text size="sm" weight="semibold" style={{ color: colors.accent }}>
                {hearing.time}
              </Text>
            </HStack>
          )}
        </HStack>
      </VStack>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* 3. COURT & LOCATION */}
      <VStack space="sm">
        <Text size="xs" subtle weight="medium">
          Локація та суд
        </Text>

        <Card variant="elevated" style={styles.infoCard}>
          <HStack space="md" style={styles.infoCardRow}>
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: colors.tags.info.bg },
              ]}
            >
              <MapPin size={20} color={colors.tags.info.text} />
            </View>

            <VStack space="2xs" style={styles.flex1}>
              <Text size="md" weight="semibold" style={styles.cardTitle}>
                {hearing.court}
              </Text>
              {Boolean(hearing.address) && (
                <Text size="xs" subtle>
                  {hearing.address}
                </Text>
              )}
              {Boolean(hearing.room) && (
                <Text size="xs" subtle>
                  {hearing.room}
                </Text>
              )}
            </VStack>
          </HStack>
        </Card>

        {Boolean(hearing.videoConferenceUrl) && (
          <TouchableOpacity activeOpacity={0.75} onPress={handleOpenVkz}>
            <Card variant="elevated" style={styles.infoCard}>
              <HStack space="md" style={styles.infoCardRow}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.tags.info.bg },
                  ]}
                >
                  <Video size={20} color={colors.tags.info.text} />
                </View>

                <VStack space="2xs" style={styles.flex1}>
                  <Text
                    size="sm"
                    weight="semibold"
                    style={{ color: colors.accent }}
                  >
                    Відеоконференція (ВКЗ)
                  </Text>
                  <Text size="xs" subtle numberOfLines={1}>
                    {hearing.videoConferenceUrl}
                  </Text>
                </VStack>

                <ExternalLink size={16} color={colors.textTertiary} />
              </HStack>
            </Card>
          </TouchableOpacity>
        )}
      </VStack>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* 4. JUDGE */}
      <VStack space="sm">
        <Text size="xs" subtle weight="medium">
          Склад суду / Суддя
        </Text>

        <HStack space="sm" style={styles.alignCenter}>
          <Scale size={16} color={colors.textSecondary} />
          <Text size="sm" weight="medium" style={styles.flex1}>
            {hearing.judge || "Головуючий суддя уточнюється"}
          </Text>
        </HStack>
      </VStack>

      {/* 5. ACTION BUTTON */}
      <View style={styles.actionSection}>
        <SecondaryButton
          size="md"
          style={styles.secondaryActionButton}
          onPress={() => {
            Alert.alert(
              "Внести в календар?",
              `Додати засідання від ${formattedDate} до календаря телефону?`,
              [
                { text: "Скасувати", style: "cancel" },
                {
                  text: "Додати",
                  onPress: () => {
                    void (async () => {
                      const result = await exportHearingsToDeviceCalendar([
                        hearing,
                      ]);
                      if (result.error) {
                        toast.error("Календар", result.error);
                        return;
                      }
                      if (result.added > 0) {
                        toast.success(
                          "Календар",
                          `Засідання від ${formattedDate} додано в календар!`
                        );
                      } else {
                        toast.info(
                          "Календар",
                          "Не вдалося додати засідання — перевірте формат дати."
                        );
                      }
                    })();
                  },
                },
              ]
            );
          }}
        >
          <ButtonIcon as={CalendarIcon} size={16} />
          <ButtonText>Занести в календар</ButtonText>
        </SecondaryButton>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  pillBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderCurve: "continuous",
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  titleBlock: {
    marginTop: 18,
  },
  titleHeading: {
    lineHeight: 26,
  },
  scheduleRow: {
    marginTop: 6,
    flexWrap: "wrap",
    alignItems: "center",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
    marginVertical: 20,
  },
  infoCard: {
    padding: 16,
  },
  infoCardRow: {
    alignItems: "center",
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    lineHeight: 20,
  },
  actionSection: {
    marginTop: 24,
  },
  secondaryActionButton: {
    width: "100%",
  },
  alignCenter: {
    alignItems: "center",
  },
  flex1: {
    flex: 1,
  },
});
