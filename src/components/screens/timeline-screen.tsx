import { CaseSectionTab } from "@/components/screens/cases/case-detail-screen";
import { AppTabKey } from "@/components/tab-bar";
import {
  Badge,
  BadgeText,
  Card,
  Divider,
  EmptyState,
  Heading,
  HStack,
  RelativeTime,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  CalendarIcon,
  ChatIcon,
  CheckSquareIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  LockIcon,
  ReceiptIcon,
  ScrollIcon,
} from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity } from "react-native";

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

export interface TimelineNavigateContext {
  caseId?: string;
  subScreen?: CaseSectionTab;
  invoiceId?: string;
  hearingId?: string;
  taskId?: string;
  clientId?: string;
}

interface TimelineScreenProps {
  onNavigate?: (tab: AppTabKey, contextData?: TimelineNavigateContext) => void;
}

export function TimelineScreen({ onNavigate }: TimelineScreenProps) {
  const {
    timeline,
    hasMoreTimeline,
    isLoadingMoreTimeline,
    loadMoreTimeline,
    cases,
    archivedCases,
    invoices,
    standaloneTasks,
  } = useAppData();
  const { role } = useRole();
  const { colors } = useBaseTheme();

  const filteredEvents = timeline.filter((evt) => {
    if (role === "client") {
      return !evt.lawyerOnly;
    }
    return true;
  });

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
        return { label: "Справа", action: "info" as const, Icon: ScrollIcon };
      case "hearing":
        return { label: "Засідання", action: "purple" as const, Icon: CalendarIcon };
      case "invoice":
        return { label: "Рахунок", action: "success" as const, Icon: ReceiptIcon };
      case "task":
        return { label: "Завдання", action: "warning" as const, Icon: CheckSquareIcon };
      case "note":
        return { label: "Нотатка", action: "yellow" as const, Icon: FileTextIcon };
      case "message":
        return { label: "Чат", action: "info" as const, Icon: ChatIcon };
      default:
        return { label: "Система", action: "muted" as const, Icon: ClockIcon };
    }
  };

  const handleEventPress = (event: (typeof filteredEvents)[0]) => {
    if (!onNavigate) return;
    const allCases = [...cases, ...archivedCases];
    const targetCase = event.caseId
      ? allCases.find((c) => c.id === event.caseId)
      : undefined;

    switch (event.type) {
      case "case":
      case "note":
        onNavigate("cases", { caseId: event.caseId });
        break;
      case "hearing": {
        const matchedHearing =
          (event.entityId
            ? targetCase?.hearings.find((h) => h.id === event.entityId)
            : undefined) ??
          targetCase?.hearings.find((h) => {
            const fullDesc = h.room ? `${h.court}, ${h.room}` : h.court;
            return (
              event.description === fullDesc ||
              (Boolean(h.court) && event.description.startsWith(h.court))
            );
          });
        onNavigate("cases", {
          caseId: event.caseId,
          subScreen: "hearings",
          hearingId: matchedHearing?.id,
        });
        break;
      }
      case "task": {
        if (event.caseId) {
          const matchedTask =
            (event.entityId
              ? targetCase?.tasks.find((t) => t.id === event.entityId)
              : undefined) ??
            targetCase?.tasks.find((t) => t.title === event.description);
          onNavigate("cases", {
            caseId: event.caseId,
            subScreen: "tasks",
            taskId: matchedTask?.id,
          });
        } else {
          const matchedStandalone =
            (event.entityId
              ? standaloneTasks.find((t) => t.id === event.entityId)
              : undefined) ??
            standaloneTasks.find((t) => t.title === event.description);
          onNavigate("tasks", { taskId: matchedStandalone?.id });
        }
        break;
      }
      case "invoice": {
        const numberMatch = /№\s*([^\s—–,]+)/.exec(event.title);
        const extractedNumber = numberMatch?.[1]?.trim();
        const matchedInvoice =
          (event.entityId
            ? invoices.find((inv) => inv.id === event.entityId)
            : undefined) ??
          (extractedNumber
            ? invoices.find(
                (inv) =>
                  inv.number === extractedNumber &&
                  (!event.caseId || inv.caseId === event.caseId),
              ) ?? invoices.find((inv) => inv.number === extractedNumber)
            : undefined);
        const targetCaseId = matchedInvoice?.caseId || event.caseId;
        onNavigate("cases", {
          caseId: targetCaseId,
          subScreen: "invoices",
          invoiceId: matchedInvoice?.id,
        });
        break;
      }
      case "message":
        onNavigate("messages", { clientId: event.clientId });
        break;
      default:
        if (event.caseId) {
          onNavigate("cases", { caseId: event.caseId });
        }
        break;
    }
  };

  const isEmpty = groupedEvents.length === 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.container, isEmpty && styles.emptyContainer]}
    >
      {isEmpty ? (
        <EmptyState
          image={EMPTY_STATE_IMAGES.timeline}
          title="Подій поки немає"
          description="Оновлення по справах, засіданнях, завданнях і рахунках з'являтимуться тут автоматично."
        />
      ) : (
        <VStack space="lg" style={styles.groupsContainer}>
          {groupedEvents.map((group) => (
            <VStack key={group.date} space="sm" style={styles.groupSection}>
              <Divider label={formatDateHeader(group.date)} />

              <VStack space="sm" style={styles.cardsList}>
                {group.events.map((event) => {
                  const badgeInfo = getEventBadge(event.type);
                  const IconComponent = badgeInfo.Icon;
                  const tagColor = colors.tags[badgeInfo.action].text;

                  if (event.type === "task") {
                    const linkedCase = event.caseId
                      ? cases.find((c) => c.id === event.caseId)
                      : undefined;

                    return (
                      <TouchableOpacity
                        key={event.id}
                        activeOpacity={0.7}
                        onPress={() => handleEventPress(event)}
                      >
                        <Card variant="elevated" style={styles.fullWidthCard}>
                          <VStack space="xs">
                            <HStack space="xs" style={styles.metaRow}>
                              <Badge action="warning">
                                <CheckSquareIcon size={13} color={tagColor} />
                                <BadgeText action="warning">Завдання</BadgeText>
                              </Badge>
                              {event.lawyerOnly && (
                                <LockIcon size={14} color={colors.textTertiary} />
                              )}
                              <Text size="2xs" subtle weight="medium">
                                •
                              </Text>
                              <RelativeTime
                                date={
                                  event.createdAtIso ??
                                  (event.time ? `${event.date} ${event.time}` : event.date)
                                }
                                size="2xs"
                                subtle
                                weight="medium"
                              />
                            </HStack>

                            <Text
                              size="md"
                              weight="semibold"
                              numberOfLines={2}
                              style={styles.taskTitle}
                            >
                              {event.title}
                            </Text>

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

                  return (
                    <TouchableOpacity
                      key={event.id}
                      activeOpacity={0.7}
                      onPress={() => handleEventPress(event)}
                    >
                      <Card variant="elevated" style={styles.fullWidthCard}>
                        <VStack space="xs">
                          <HStack space="xs" style={styles.metaRow}>
                            <Badge action={badgeInfo.action}>
                              <IconComponent size={13} color={tagColor} />
                              <BadgeText action={badgeInfo.action}>{badgeInfo.label}</BadgeText>
                            </Badge>
                            {event.lawyerOnly && <LockIcon size={14} color={colors.textTertiary} />}
                            <Text size="2xs" subtle weight="medium">
                              •
                            </Text>
                            <RelativeTime
                              date={
                                event.createdAtIso ??
                                (event.time ? `${event.date} ${event.time}` : event.date)
                              }
                              size="2xs"
                              subtle
                              weight="medium"
                            />
                          </HStack>

                          <Heading size="sm" weight="semibold" style={styles.mt1}>
                            {event.title}
                          </Heading>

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

          {hasMoreTimeline && (
            <TouchableOpacity
              activeOpacity={0.7}
              disabled={isLoadingMoreTimeline}
              onPress={() => void loadMoreTimeline()}
              style={styles.loadMoreRow}
            >
              <HStack space="xs" style={styles.loadMoreInner}>
                <Text size="sm" subtle weight="medium">
                  Завантажити ще
                </Text>
                {isLoadingMoreTimeline ? (
                  <ActivityIndicator size="small" color={colors.textSecondary} />
                ) : (
                  <ChevronDownIcon size={16} color={colors.textSecondary} />
                )}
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
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  groupsContainer: {
    width: "100%",
  },
  groupSection: {
    width: "100%",
  },
  cardsList: {
    width: "100%",
  },
  fullWidthCard: {
    width: "100%",
    padding: 14,
  },
  taskTitle: {
    marginTop: 2,
  },
  metaRow: {
    alignItems: "center",
    flexWrap: "wrap",
    width: "100%",
  },
  eventDesc: {
    lineHeight: 18,
    marginTop: 2,
  },
  mt1: {
    marginTop: 3,
  },
  loadMoreRow: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  loadMoreInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
});
