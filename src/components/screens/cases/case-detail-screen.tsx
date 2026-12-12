import {
  Badge,
  BadgeText,
  ButtonIcon,
  ButtonText,
  Card,
  ClientCard,
  Heading,
  HStack,
  RelativeTime,
  SecondaryButton,
  SubtleButton,
  SubtleCircleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { EditIcon, PlusIcon } from "@/components/ui/icons";
import { BasePalette } from "@/constants/theme";
import { useRole } from "@/context/role-context";
import { CaseItem } from "@/data/mock-data";
import { Image, type ImageSource } from "expo-image";
import { History, RefreshCcwDot, Scroll } from "lucide-react-native";
import { ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from "react-native";

export type CaseSectionTab = "docs" | "hearings" | "invoices" | "tasks" | "stateHistory";

interface CaseDetailScreenProps {
  caseItem: CaseItem;
  invoicesCount?: number;
  onSelectSubScreen: (tab: CaseSectionTab) => void;
  onEditPublicState: () => void;
  onAddNote: () => void;
  onEditNote: (note: { id: string; text: string }) => void;
  onOpenChat?: (clientId: string, caseId: string) => void;
  onOpenClientDetail?: (clientId: string, caseId: string) => void;
}

const CASE_TYPE_BADGE_ACTION: Record<
  CaseItem["caseType"],
  "purple" | "warning" | "error" | "yellow"
> = {
  Цивільна: "purple",
  Господарська: "warning",
  Кримінальна: "error",
  Адміністративна: "yellow",
};

interface CaseSectionCardIllustrationConfig {
  width: number;
  height: number;
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  opacity?: number;
}

interface CaseSectionCardConfig {
  key: CaseSectionTab;
  title: string;
  backgroundColor: string;
  borderColor: string;
  lightTitleColor: string;
  image: ImageSource;
  illustration: CaseSectionCardIllustrationConfig;
}

function withOpacity(color: string, opacity: number): string {
  const rgbaMatch = color.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*[\d.]+)?\s*\)$/i,
  );
  if (rgbaMatch) {
    return `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, ${opacity})`;
  }
  const hexMatch = color.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i);
  if (hexMatch) {
    const r = parseInt(hexMatch[1], 16);
    const g = parseInt(hexMatch[2], 16);
    const b = parseInt(hexMatch[3], 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  }
  return color;
}

const CASE_SECTION_CARD_ROWS: [CaseSectionCardConfig, CaseSectionCardConfig][] = [
  [
    {
      key: "docs",
      title: "Документи",
      backgroundColor: "#215ec940",
      borderColor: "rgba(96, 165, 250, 0.35)",
      lightTitleColor: "#1D4ED8",
      image: require("../../../../assets/images/illustrations/documents_card_bg.png"),
      illustration: {
        width: 86,
        height: 86,
        top: 10,
        right: -14,
      },
    },
    {
      key: "hearings",
      title: "Засідання",
      backgroundColor: "#6230be40",
      borderColor: "rgba(167, 139, 250, 0.35)",
      lightTitleColor: "#5B21B6",
      image: require("../../../../assets/images/illustrations/hearings_card_bg.png"),
      illustration: {
        width: 86,
        height: 86,
        top: 14,
        right: -18,
      },
    },
  ],
  [
    {
      key: "invoices",
      title: "Рахунки",
      backgroundColor: "#25aa9f40",
      borderColor: "rgba(45, 212, 191, 0.32)",
      lightTitleColor: "#0F766E",
      image: require("../../../../assets/images/illustrations/invoices_card_bg.png"),
      illustration: {
        width: 86,
        height: 86,
        top: 10,
        right: -6,
      },
    },
    {
      key: "tasks",
      title: "Завдання",
      backgroundColor: "#bb5c1c40",
      borderColor: "rgba(251, 146, 60, 0.35)",
      lightTitleColor: "#e96235",
      image: require("../../../../assets/images/illustrations/tasks_card_bg.png"),
      illustration: {
        width: 86,
        height: 86,
        top: 14,
        right: -16,
      },
    },
  ],
];

export function CaseDetailScreen({
  caseItem,
  onSelectSubScreen,
  onEditPublicState,
  onAddNote,
  onEditNote,
  onOpenChat,
  onOpenClientDetail,
}: CaseDetailScreenProps) {
  const { role, user, lawyerProfile } = useRole();
  const { isDark, colors } = useBaseTheme();
  const caseNumberColor = isDark ? "#4DA3FF" : colors.accent;
  const { width: screenWidth } = useWindowDimensions();

  const clientsList =
    caseItem.clients.length > 0
      ? caseItem.clients
      : [
          {
            id: caseItem.clientId,
            name: caseItem.clientName,
            phone: caseItem.clientPhone,
            email: caseItem.clientEmail,
            avatarColorIndex: undefined,
            privateLabel: undefined,
          },
        ];

  const clientCardWidth =
    clientsList.length > 1
      ? Math.max(200, Math.min(screenWidth - 120, 232))
      : Math.min(256, screenWidth - 32);

  const categoryBadgeAction = CASE_TYPE_BADGE_ACTION[caseItem.caseType] ?? "muted";

  return (
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      {/* 1. TOP HEADER */}
      <VStack space="xs" style={styles.caseHeaderSection}>
        <HStack space="xs" style={styles.alignCenter}>
          <View style={styles.caseNumberRow}>
            <Text size="sm" weight="semibold" style={{ color: caseNumberColor }}>
              <Scroll size={14} color={caseNumberColor} /> № {caseItem.caseNumber}
            </Text>
            <Badge action={caseItem.status === "Відкрита" ? "info" : "muted"}>
              <BadgeText action={caseItem.status === "Відкрита" ? "info" : "muted"}>
                {caseItem.status}
              </BadgeText>
            </Badge>
          </View>
        </HStack>

        <Heading size="xl">{caseItem.title}</Heading>

        {caseItem.caseType ? (
          <HStack space="xs" style={styles.categoryBadgesRow}>
            <Badge action={categoryBadgeAction} style={styles.categoryBadge}>
              <BadgeText action={categoryBadgeAction} style={styles.categoryBadgeText}>
                {caseItem.caseType}
              </BadgeText>
            </Badge>
          </HStack>
        ) : null}
      </VStack>

      {/* 3. PUBLIC CASE STATE */}
      <VStack space="xs" style={styles.caseState}>
        <Text
          size="xs"
          style={{
            color: isDark ? BasePalette.dark.textTertiary : BasePalette.light.textTertiary,
          }}
        >
          Стан справи • Оновлено{" "}
          <RelativeTime
            date={caseItem.stateUpdatedAtIso ?? caseItem.stateUpdatedAt}
            prefix=""
            style={{
              color: isDark ? BasePalette.dark.textTertiary : BasePalette.light.textTertiary,
            }}
            size="xs"
          />
        </Text>

        <VStack space="sm">
          <HStack style={{ alignItems: "flex-start" }}>
            <Text size="sm" style={styles.stateText}>
              {caseItem.currentPublicState}
            </Text>
          </HStack>
          {role === "lawyer" ? (
            <HStack space="sm" style={styles.stateActionsRow}>
              <SecondaryButton
                size="sm"
                onPress={onEditPublicState}
                style={styles.updateStateButton}
              >
                <ButtonIcon as={RefreshCcwDot} size={14} />
                <ButtonText>Оновити</ButtonText>
              </SecondaryButton>
              <SubtleButton
                size="sm"
                onPress={() => onSelectSubScreen("stateHistory")}
                style={styles.historyStateButton}
              >
                <ButtonIcon as={History} size={14} />
                <ButtonText>Історія</ButtonText>
              </SubtleButton>
            </HStack>
          ) : (
            <SubtleButton size="sm" onPress={() => onSelectSubScreen("stateHistory")}>
              <ButtonIcon as={History} size={14} />
              <ButtonText>Історія змін</ButtonText>
            </SubtleButton>
          )}
        </VStack>
      </VStack>

      {/* 2. SECTION CARDS 2x2 GRID */}
      <VStack space="sm" style={styles.sectionButtonsGrid}>
        {CASE_SECTION_CARD_ROWS.map((row, rowIndex) => (
          <HStack key={rowIndex} space="sm" style={styles.sectionButtonsRow}>
            {row.map((card) => (
              <TouchableOpacity
                key={card.key}
                onPress={() => onSelectSubScreen(card.key)}
                activeOpacity={0.82}
                style={[
                  styles.sectionButton,
                  {
                    backgroundColor: isDark
                      ? card.backgroundColor
                      : withOpacity(card.backgroundColor, 0.12),
                    borderColor: card.borderColor,
                  },
                ]}
              >
                <Image
                  source={card.image}
                  contentFit="contain"
                  style={[styles.sectionCardIllustration, card.illustration]}
                />
                <Text
                  size="md"
                  weight="semibold"
                  numberOfLines={1}
                  style={[styles.sectionCardTitle, !isDark && { color: card.lightTitleColor }]}
                >
                  {card.title}
                </Text>
              </TouchableOpacity>
            ))}
          </HStack>
        ))}
      </VStack>

      {/* 4. CLIENT / LAWYER CARD */}
      <HStack style={styles.sectionLabelRow}>
        <Text size="xs">
          {role === "client"
            ? "Адвокат"
            : caseItem.clients.length > 1
              ? `Клієнти (${caseItem.clients.length})`
              : "Клієнт"}
        </Text>
      </HStack>

      {role === "client" ? (
        <ClientCard
          name={lawyerProfile.name}
          phone={lawyerProfile.phone}
          email={lawyerProfile.email}
          avatarColorIndex={lawyerProfile.avatarColorIndex}
          onChatPress={
            onOpenChat
              ? () => onOpenChat(user?.id || caseItem.clientId || "", caseItem.id)
              : undefined
          }
          style={styles.clientSectionCard}
        />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.clientsScrollView}
          contentContainerStyle={styles.clientsScrollContent}
        >
          {clientsList.map((client) => (
            <ClientCard
              key={client.id}
              name={client.name}
              phone={client.phone}
              email={client.email}
              avatarColorIndex={client.avatarColorIndex}
              privateLabel={client.privateLabel}
              onPress={
                client.id && onOpenClientDetail
                  ? () => onOpenClientDetail(client.id, caseItem.id)
                  : undefined
              }
              onChatPress={
                onOpenChat ? () => onOpenChat(client.id || user?.id || "", caseItem.id) : undefined
              }
              style={{ width: clientCardWidth }}
            />
          ))}
        </ScrollView>
      )}

      {/* 5. PERSONAL NOTES */}
      {role === "lawyer" && (
        <VStack space="sm" style={styles.notesSection}>
          <HStack style={styles.sectionLabelRow}>
            <Text size="xs">
              {caseItem.notes.length > 0
                ? `Особисті нотатки (${caseItem.notes.length})`
                : "Особисті нотатки"}
            </Text>
          </HStack>

          {caseItem.notes.length === 0 ? (
            <Text size="xs" subtle>
              Особистих нотаток по цій справі ще немає.
            </Text>
          ) : (
            <VStack space="sm">
              {caseItem.notes.map((note) => (
                <Card
                  key={note.id}
                  variant="elevated"
                  style={[
                    styles.paleYellowNoteCard,
                    {
                      backgroundColor: isDark ? "#372E20" : "#FBF3DB",
                      borderColor: isDark ? "#4B3F2B" : "#EEDCA3",
                    },
                  ]}
                >
                  <HStack space="sm" style={styles.noteCardRow}>
                    <VStack space="2xs" style={styles.flex1}>
                      <Text size="xs" style={styles.noteText}>
                        {note.text}
                      </Text>
                      <RelativeTime
                        date={note.updatedAtIso ?? note.createdAt}
                        prefix="Оновлено"
                        size="2xs"
                        subtle
                        style={styles.noteDate}
                      />
                    </VStack>

                    <SubtleCircleButton
                      size="sm"
                      accessibilityLabel="Редагувати нотатку"
                      style={({ pressed }) => ({
                        backgroundColor: isDark
                          ? pressed
                            ? "#5A4B34"
                            : "#483C29"
                          : pressed
                            ? "#EBD9A8"
                            : "#F3E5BC",
                      })}
                      onPress={() => onEditNote(note)}
                    >
                      <ButtonIcon as={EditIcon} size={14} />
                    </SubtleCircleButton>
                  </HStack>
                </Card>
              ))}
            </VStack>
          )}

          <SubtleButton size="sm" onPress={onAddNote}>
            <ButtonIcon as={PlusIcon} size={14} />
            <ButtonText>Додати нотатку</ButtonText>
          </SubtleButton>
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
  time: {},
  caseHeaderSection: {
    marginTop: 10,
    marginBottom: 12,
  },
  categoryBadgesRow: {
    flexWrap: "wrap",
    marginTop: 4,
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
  sectionButtonsGrid: {
    width: "100%",
    marginBottom: 18,
  },
  sectionButtonsRow: {
    width: "100%",
  },
  sectionButton: {
    flex: 1,
    height: 106,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 18,
    borderCurve: "continuous",
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "flex-start",
    justifyContent: "flex-end",
  },
  sectionCardIllustration: {
    position: "absolute",
    opacity: 1,
  },
  sectionCardTitle: {
    zIndex: 1,
    color: "#FFFFFF",
  },
  sectionLabelRow: {
    marginBottom: 8,
  },
  clientsScrollView: {
    marginHorizontal: -16,
    marginBottom: 14,
  },
  clientsScrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 12,
    alignItems: "stretch",
  },

  stateCard: {
    marginBottom: 14,
  },
  stateActionsRow: {
    width: "100%",
    alignItems: "center",
    marginTop: 8,
  },
  updateStateButton: {
    flex: 2,
  },
  historyStateButton: {
    flex: 1,
  },
  stateText: {
    lineHeight: 22,
    fontWeight: "500",
  },
  clientSectionCard: {
    marginBottom: 14,
    width: 256,
    maxWidth: "100%",
  },
  notesSection: {
    marginTop: 4,
  },
  paleYellowNoteCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 16,
    borderCurve: "continuous",
  },
  noteCardRow: {
    alignItems: "flex-start",
    width: "100%",
  },
  noteText: {
    lineHeight: 18,
  },
  noteDate: {
    marginTop: 4,
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
  },
  flex1: {
    flex: 1,
  },
  caseState: { marginBottom: 24 },
  caseNumberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
  },
});
