import { AppTabKey } from "@/components/tab-bar";
import {
  Badge,
  BadgeText,
  Card,
  Heading,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import {
  BriefcaseIcon,
  CalendarIcon,
  ChatIcon,
  CheckSquareIcon,
  ClockIcon,
  LockIcon,
  ReceiptIcon,
} from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

function formatDateHeader(dateStr: string) {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const y = parts[0];
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const monthNames = [
    "січня",
    "лютого",
    "березня",
    "квітня",
    "травня",
    "червня",
    "липня",
    "серпня",
    "вересня",
    "жовтня",
    "листопада",
    "грудня",
  ];
  return `${d} ${monthNames[m - 1] ?? parts[1]} ${y} р.`;
}

interface TimelineScreenProps {
  onNavigate?: (tab: AppTabKey, contextData?: { caseId?: string }) => void;
}

export function TimelineScreen({ onNavigate }: TimelineScreenProps) {
  const { timeline, cases } = useAppData();
  const { role } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Filter events based on role: client doesn't see lawyer-only internal notes
  const filteredEvents = timeline.filter((evt) => {
    if (role === "client") {
      return !evt.lawyerOnly;
    }
    return true;
  });

  // Group events by date
  const groupedEvents: { date: string; events: typeof filteredEvents }[] = [];
  filteredEvents.forEach((evt) => {
    const existing = groupedEvents.find((g) => g.date === evt.date);
    if (existing) {
      existing.events.push(evt);
    } else {
      groupedEvents.push({ date: evt.date, events: [evt] });
    }
  });

  const getEventBadge = (type: string) => {
    switch (type) {
      case "case":
        return {
          label: "Справа",
          action: "info" as const,
          Icon: BriefcaseIcon,
        };
      case "hearing":
        return {
          label: "Засідання",
          action: "purple" as const,
          Icon: CalendarIcon,
        };
      case "invoice":
        return {
          label: "Рахунок",
          action: "success" as const,
          Icon: ReceiptIcon,
        };
      case "task":
        return {
          label: "Задача",
          action: "muted" as const,
          Icon: CheckSquareIcon,
        };
      case "message":
        return { label: "Чат", action: "info" as const, Icon: ChatIcon };
      default:
        return { label: "Система", action: "muted" as const, Icon: ClockIcon };
    }
  };

  const handleEventPress = (event: (typeof filteredEvents)[0]) => {
    if (!onNavigate) return;
    switch (event.type) {
      case "case":
      case "hearing":
      case "task":
        onNavigate("cases", { caseId: event.caseId });
        break;
      case "invoice":
        onNavigate("invoices");
        break;
      case "message":
        onNavigate("messages");
        break;
      default:
        break;
    }
  };

  const dividerLineColor = isDark ? "#334155" : "#E2E8F0";
  const dividerBadgeBg = isDark ? "#1E293B" : "#F1F5F9";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Date groups */}
      <VStack space="lg" style={styles.groupsContainer}>
        {groupedEvents.map((group) => (
          <VStack key={group.date} space="sm" style={styles.groupSection}>
            {/* Date separator divider */}
            <HStack style={styles.dividerRow}>
              <View
                style={[
                  styles.dividerLine,
                  { backgroundColor: dividerLineColor },
                ]}
              />
              <View
                style={[styles.dateBadge, { backgroundColor: dividerBadgeBg }]}
              >
                <Text size="xs" weight="bold">
                  {formatDateHeader(group.date)}
                </Text>
              </View>
              <View
                style={[
                  styles.dividerLine,
                  { backgroundColor: dividerLineColor },
                ]}
              />
            </HStack>

            {/* Full-width Cards for this date */}
            <VStack space="sm" style={styles.cardsList}>
              {group.events.map((event) => {
                if (event.type === "task") {
                  const linkedCase = event.caseId
                    ? cases.find((c) => c.id === event.caseId)
                    : undefined;
                  const orangeTextColor = isDark ? "#FB923C" : "#EA580C";
                  const orangeBadgeBg = isDark
                    ? "rgba(249, 115, 22, 0.22)"
                    : "rgba(234, 88, 12, 0.14)";

                  return (
                    <TouchableOpacity
                      key={event.id}
                      activeOpacity={0.7}
                      onPress={() => handleEventPress(event)}
                    >
                      <Card variant="elevated" style={styles.compactTaskCard}>
                        <VStack space="xs">
                          {/* Top row: Left = Orange "Завдання" badge with icon (+ Lock if internal); Right = Date */}
                          <HStack style={styles.justifyBetween}>
                            <HStack space="xs" style={styles.alignCenter}>
                              <View
                                style={[
                                  styles.orangeTaskBadge,
                                  { backgroundColor: orangeBadgeBg },
                                ]}
                              >
                                <CheckSquareIcon
                                  size={14}
                                  color={orangeTextColor}
                                />
                                <Text
                                  size="xs"
                                  weight="semibold"
                                  style={{ color: orangeTextColor }}
                                >
                                  Завдання
                                </Text>
                              </View>
                              {event.lawyerOnly && (
                                <LockIcon size={14} color="#868686" />
                              )}
                            </HStack>

                            <Text size="xs" subtle weight="semibold">
                              {event.time} • {event.date}
                            </Text>
                          </HStack>

                          {/* Title */}
                          <Text
                            size="md"
                            weight="semibold"
                            numberOfLines={2}
                            style={styles.taskTitle}
                          >
                            {event.title}
                          </Text>

                          {/* Linked Case (grayish) */}
                          {linkedCase ? (
                            <Text size="xs" subtle numberOfLines={1}>
                              № {linkedCase.caseNumber} ({linkedCase.title})
                            </Text>
                          ) : null}
                        </VStack>
                      </Card>
                    </TouchableOpacity>
                  );
                }

                const badgeInfo = getEventBadge(event.type);
                const IconComponent = badgeInfo.Icon;

                return (
                  <TouchableOpacity
                    key={event.id}
                    activeOpacity={0.7}
                    onPress={() => handleEventPress(event)}
                  >
                    <Card variant="elevated" style={styles.fullWidthCard}>
                      <VStack space="xs">
                        {/* Top row: badge & full timestamp */}
                        <HStack style={styles.justifyBetween}>
                          <HStack space="xs">
                            <Badge action={badgeInfo.action}>
                              <HStack space="2xs">
                                <IconComponent
                                  size={14}
                                  color={
                                    badgeInfo.action === "info"
                                      ? isDark
                                        ? "#93C5FD"
                                        : "#1D4ED8"
                                      : badgeInfo.action === "success"
                                        ? isDark
                                          ? "#86EFAC"
                                          : "#15803D"
                                        : badgeInfo.action === "purple"
                                          ? isDark
                                            ? "#D8B4FE"
                                            : "#7E22CE"
                                          : isDark
                                            ? "#CBD5E1"
                                            : "#475569"
                                  }
                                />
                                <BadgeText action={badgeInfo.action}>
                                  {badgeInfo.label}
                                </BadgeText>
                              </HStack>
                            </Badge>
                            {event.lawyerOnly && (
                              <Badge action="error">
                                <HStack space="2xs">
                                  <LockIcon size={12} color="#DC2626" />
                                  <BadgeText action="error">
                                    Внутрішнє
                                  </BadgeText>
                                </HStack>
                              </Badge>
                            )}
                          </HStack>

                          {/* Date and Time inside card */}
                          <Text size="2xs" subtle weight="semibold">
                            {event.time} • {event.date}
                          </Text>
                        </HStack>

                        {/* Title */}
                        <Heading size="sm" weight="semibold" style={styles.mt1}>
                          {event.title}
                        </Heading>

                        {/* Description */}
                        <Text size="xs" subtle style={styles.eventDesc}>
                          {event.description}
                        </Text>
                      </VStack>
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </VStack>
          </VStack>
        ))}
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
  topBar: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  header: {
    marginBottom: 16,
  },
  groupsContainer: {
    width: "100%",
  },
  groupSection: {
    width: "100%",
  },
  dividerRow: {
    alignItems: "center",
    marginVertical: 6,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dateBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginHorizontal: 8,
  },
  cardsList: {
    width: "100%",
  },
  fullWidthCard: {
    width: "100%",
    padding: 14,
  },
  compactTaskCard: {
    width: "100%",
    padding: 14,
    borderRadius: 12,
  },
  orangeTaskBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 4,
  },
  taskTitle: {
    marginTop: 4,
    marginBottom: 2,
  },
  alignCenter: {
    alignItems: "center",
    gap: 5,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  eventDesc: {
    lineHeight: 18,
    marginTop: 2,
  },
  mt1: {
    marginTop: 4,
  },
});
