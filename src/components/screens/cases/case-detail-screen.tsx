import {
  Badge,
  BadgeText,
  Box,
  ButtonIcon,
  ButtonText,
  Card,
  ClientCard,
  Heading,
  HStack,
  RelativeTime,
  SubtleButton,
  SubtleCircleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  CalendarIcon,
  CheckSquareIcon,
  EditIcon,
  FileTextIcon,
  PlusIcon,
  ReceiptIcon,
} from "@/components/ui/icons";
import { BasePalette } from "@/constants/theme";
import { useRole } from "@/context/role-context";
import { CaseItem } from "@/data/mock-data";
import { RefreshCcwDot, Scroll } from "lucide-react-native";
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

export type CaseSectionTab = "docs" | "hearings" | "invoices" | "tasks";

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

  const categoryBadgeAction =
    CASE_TYPE_BADGE_ACTION[caseItem.caseType] ?? "muted";

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {/* 1. TOP HEADER */}
      <VStack space="xs" style={styles.caseHeaderSection}>
        <HStack space="xs" style={styles.alignCenter}>
          <View style={styles.caseNumberRow}>
            <Text size="sm" weight="semibold" style={styles.caseNumberText}>
              <Scroll size={14} color={BasePalette.dark.accent} /> №{" "}
              {caseItem.caseNumber}
            </Text>
            <Badge action={caseItem.status === "Відкрита" ? "info" : "muted"}>
              <BadgeText
                action={caseItem.status === "Відкрита" ? "info" : "muted"}
              >
                {caseItem.status}
              </BadgeText>
            </Badge>
          </View>
        </HStack>

        <Heading size="xl">{caseItem.title}</Heading>

        {caseItem.caseType ? (
          <HStack space="xs" style={styles.categoryBadgesRow}>
            <Badge action={categoryBadgeAction} style={styles.categoryBadge}>
              <BadgeText
                action={categoryBadgeAction}
                style={styles.categoryBadgeText}
              >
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
            color: isDark
              ? BasePalette.dark.textTertiary
              : BasePalette.light.textTertiary,
          }}
        >
          Стан справи • Оновлено{" "}
          <RelativeTime
            date={caseItem.stateUpdatedAtIso ?? caseItem.stateUpdatedAt}
            prefix=""
            style={{
              color: isDark
                ? BasePalette.dark.textTertiary
                : BasePalette.light.textTertiary,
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
          {role === "lawyer" && (
            <SubtleButton size="sm" onPress={onEditPublicState}>
              <ButtonIcon as={RefreshCcwDot} size={14} />
              <ButtonText>Оновити</ButtonText>
            </SubtleButton>
          )}
        </VStack>
      </VStack>

      {/* 2. SECTION CARDS 2x2 GRID */}
      <VStack space="sm" style={styles.sectionButtonsGrid}>
        <HStack space="sm" style={styles.sectionButtonsRow}>
          <TouchableOpacity
            onPress={() => onSelectSubScreen("docs")}
            activeOpacity={0.7}
            style={[styles.sectionButton, { backgroundColor: colors.card }]}
          >
            <Box
              style={[
                styles.caseButtonIcon,
                { backgroundColor: colors.tags.info.bg },
              ]}
            >
              <FileTextIcon size={26} color={colors.tags.info.text} />
            </Box>
            <Text size="sm" weight="semibold">
              Документи
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onSelectSubScreen("hearings")}
            activeOpacity={0.7}
            style={[styles.sectionButton, { backgroundColor: colors.card }]}
          >
            <Box
              style={[
                styles.caseButtonIcon,
                { backgroundColor: colors.tags.purple.bg },
              ]}
            >
              <CalendarIcon size={26} color={colors.tags.purple.text} />
            </Box>
            <Text size="sm" weight="semibold">
              Засідання
            </Text>
          </TouchableOpacity>
        </HStack>

        <HStack space="sm" style={styles.sectionButtonsRow}>
          <TouchableOpacity
            onPress={() => onSelectSubScreen("invoices")}
            activeOpacity={0.7}
            style={[styles.sectionButton, { backgroundColor: colors.card }]}
          >
            <Box
              style={[
                styles.caseButtonIcon,
                { backgroundColor: colors.tags.success.bg },
              ]}
            >
              <ReceiptIcon size={26} color={colors.tags.success.text} />
            </Box>
            <Text size="sm" weight="semibold">
              Рахунки
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onSelectSubScreen("tasks")}
            activeOpacity={0.7}
            style={[styles.sectionButton, { backgroundColor: colors.card }]}
          >
            <Box
              style={[
                styles.caseButtonIcon,
                { backgroundColor: colors.tags.warning.bg },
              ]}
            >
              <CheckSquareIcon size={26} color={colors.tags.warning.text} />
            </Box>
            <Text size="sm" weight="semibold">
              Завдання
            </Text>
          </TouchableOpacity>
        </HStack>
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
              ? () =>
                  onOpenChat(user?.id || caseItem.clientId || "", caseItem.id)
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
                onOpenChat
                  ? () => onOpenChat(client.id || user?.id || "", caseItem.id)
                  : undefined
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
  caseNumberText: {
    color: BasePalette.dark.accent,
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
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderCurve: "continuous",
    borderWidth: 0,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  caseButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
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
