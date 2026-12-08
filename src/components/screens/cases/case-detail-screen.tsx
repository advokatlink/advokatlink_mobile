import {
  Avatar,
  Badge,
  BadgeText,
  Box,
  ButtonIcon,
  ButtonText,
  Card,
  Heading,
  HStack,
  PrimaryButton,
  RelativeTime,
  SecondaryButton,
  splitFullName,
  SubtleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  CalendarIcon,
  ChatIcon,
  CheckSquareIcon,
  EditIcon,
  FileTextIcon,
  MailIcon,
  PhoneIcon,
  ReceiptIcon,
} from "@/components/ui/icons";
import { BasePalette } from "@/constants/theme";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { CaseItem } from "@/data/mock-data";
import { RefreshCcwDot, Scroll } from "lucide-react-native";
import {
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

export type CaseSectionTab = "docs" | "hearings" | "invoices" | "tasks";

interface CaseDetailScreenProps {
  caseItem: CaseItem;
  invoicesCount: number;
  onSelectSubScreen: (tab: CaseSectionTab) => void;
  onEditPublicState: () => void;
  onAddNote: () => void;
  onEditNote: (note: { id: string; text: string }) => void;
  onOpenChat?: (clientId: string, caseId: string) => void;
}

export function CaseDetailScreen({
  caseItem,
  invoicesCount,
  onSelectSubScreen,
  onEditPublicState,
  onAddNote,
  onEditNote,
  onOpenChat,
}: CaseDetailScreenProps) {
  const { role, user, lawyerProfile } = useRole();
  const { isDark, colors } = useBaseTheme();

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

      {/* 2. SECTION CARDS ROW */}
      <HStack space="xs" style={styles.sectionButtonsRow}>
        <TouchableOpacity
          onPress={() => onSelectSubScreen("docs")}
          activeOpacity={0.7}
          style={[styles.sectionButton, { backgroundColor: colors.card }]}
        >
          <HStack style={styles.caseButtons}>
            <Box style={styles.caseButtonIcon}>
              <FileTextIcon size={24} color={isDark ? "#9B9B9B" : "#787774"} />
            </Box>
            <View style={styles.itemCountBadge}>
              <Text size="2xs" weight="bold" style={styles.itemCountText}>
                {caseItem.documents.length}
              </Text>
            </View>
          </HStack>
          <HStack>
            <Text size="xs" weight="medium">
              Документи
            </Text>
          </HStack>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onSelectSubScreen("hearings")}
          activeOpacity={0.7}
          style={[styles.sectionButton, { backgroundColor: colors.card }]}
        >
          <HStack style={styles.caseButtons}>
            <Box style={styles.caseButtonIcon}>
              <CalendarIcon size={24} color={isDark ? "#9B9B9B" : "#787774"} />
            </Box>
            <View style={styles.itemCountBadge}>
              <Text size="2xs" weight="bold" style={styles.itemCountText}>
                {caseItem.hearings.length}
              </Text>
            </View>
          </HStack>
          <HStack>
            <Text size="xs" weight="medium">
              Засідання
            </Text>
          </HStack>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onSelectSubScreen("invoices")}
          activeOpacity={0.7}
          style={[styles.sectionButton, { backgroundColor: colors.card }]}
        >
          <HStack style={styles.caseButtons}>
            <Box style={styles.caseButtonIcon}>
              <ReceiptIcon size={24} color={isDark ? "#9B9B9B" : "#787774"} />
            </Box>
            <View style={styles.itemCountBadge}>
              <Text size="2xs" weight="bold" style={styles.itemCountText}>
                {invoicesCount}
              </Text>
            </View>
          </HStack>
          <HStack>
            <Text size="xs" weight="medium">
              Рахунки
            </Text>
          </HStack>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onSelectSubScreen("tasks")}
          activeOpacity={0.7}
          style={[styles.sectionButton, { backgroundColor: colors.card }]}
        >
          <HStack style={styles.caseButtons}>
            <Box style={styles.caseButtonIcon}>
              <CheckSquareIcon
                size={24}
                color={isDark ? "#9B9B9B" : "#787774"}
              />
            </Box>
            <View style={styles.itemCountBadge}>
              <Text size="2xs" weight="bold" style={styles.itemCountText}>
                {caseItem.tasks.length}
              </Text>
            </View>
          </HStack>
          <HStack>
            <Text size="xs" weight="medium">
              Задачі
            </Text>
          </HStack>
        </TouchableOpacity>
      </HStack>

      {/* 4. CLIENT / LAWYER CARD */}
      <HStack>
        <Text size="xs">
          {role === "client"
            ? "Адвокат"
            : caseItem.clients.length > 1
              ? `Клієнти (${caseItem.clients.length})`
              : "Клієнт"}
        </Text>
      </HStack>

      {role === "client" ? (
        <Card variant="elevated" style={styles.clientSectionCard}>
          <VStack space="sm">
            <HStack space="sm" style={styles.alignCenter}>
              <Avatar
                {...splitFullName(lawyerProfile.name)}
                size={40}
                colorIndex={lawyerProfile.avatarColorIndex}
              />
              <Text size="md" weight="semibold">
                {lawyerProfile.name}
              </Text>
            </HStack>
            <Text size="xs" subtle>
              Тел: {lawyerProfile.phone ?? "Не вказано"} •{" "}
              {lawyerProfile.email ?? "Не вказано"}
            </Text>

            <HStack space="xs" style={styles.actionButtonsRow}>
              <PrimaryButton
                size="xs"
                style={styles.flex1}
                onPress={() => {
                  if (onOpenChat) {
                    onOpenChat(
                      user?.id || caseItem.clientId || "",
                      caseItem.id,
                    );
                  } else {
                    toast.info("Чат", "Перехід у розділ повідомлень");
                  }
                }}
              >
                <ButtonIcon as={ChatIcon} size={14} />
                <ButtonText>Чат</ButtonText>
              </PrimaryButton>

              <SecondaryButton
                size="xs"
                style={styles.flex1}
                onPress={() => {
                  if (!lawyerProfile.email) return;
                  Linking.openURL(`mailto:${lawyerProfile.email}`).catch(() =>
                    toast.error(
                      "Помилка",
                      "Не вдалося відкрити поштовий клієнт",
                    ),
                  );
                }}
              >
                <ButtonIcon as={MailIcon} size={14} />
                <ButtonText>Email</ButtonText>
              </SecondaryButton>

              <SecondaryButton
                size="xs"
                style={styles.flex1}
                onPress={() => {
                  if (!lawyerProfile.phone) return;
                  Linking.openURL(`tel:${lawyerProfile.phone}`).catch(() =>
                    toast.error("Помилка", "Не вдалося здійснити дзвінок"),
                  );
                }}
              >
                <ButtonIcon as={PhoneIcon} size={14} />
                <ButtonText>Дзвінок</ButtonText>
              </SecondaryButton>
            </HStack>
          </VStack>
        </Card>
      ) : (
        <VStack space="sm" style={{ marginBottom: 14 }}>
          {(caseItem.clients.length > 0
            ? caseItem.clients
            : [
                {
                  id: caseItem.clientId,
                  name: caseItem.clientName,
                  phone: caseItem.clientPhone,
                  email: caseItem.clientEmail,
                },
              ]
          ).map((client) => (
            <Card
              key={client.id}
              variant="elevated"
              style={styles.clientItemCard}
            >
              <VStack space="sm">
                <HStack space="sm" style={styles.alignCenter}>
                  <Avatar
                    {...splitFullName(client.name)}
                    size={40}
                    colorIndex={client.avatarColorIndex}
                  />
                  <Text size="md" weight="semibold" style={styles.flex1}>
                    {client.name}
                  </Text>
                </HStack>
                <Text size="xs" subtle>
                  Тел: {client.phone || "Не вказано"} •{" "}
                  {client.email || "Не вказано"}
                </Text>

                <HStack space="xs" style={styles.actionButtonsRow}>
                  <PrimaryButton
                    size="xs"
                    style={styles.flex1}
                    onPress={() => {
                      if (onOpenChat) {
                        onOpenChat(client.id || user?.id || "", caseItem.id);
                      } else {
                        toast.info("Чат", "Перехід у розділ повідомлень");
                      }
                    }}
                  >
                    <ButtonIcon as={ChatIcon} size={14} />
                    <ButtonText>Чат</ButtonText>
                  </PrimaryButton>

                  <SecondaryButton
                    size="xs"
                    style={styles.flex1}
                    onPress={() => {
                      if (!client.email) {
                        toast.error("Помилка", "Email не вказано");
                        return;
                      }
                      Linking.openURL(`mailto:${client.email}`).catch(() =>
                        toast.error(
                          "Помилка",
                          "Не вдалося відкрити поштовий клієнт",
                        ),
                      );
                    }}
                  >
                    <ButtonIcon as={MailIcon} size={14} />
                    <ButtonText>Email</ButtonText>
                  </SecondaryButton>

                  <SecondaryButton
                    size="xs"
                    style={styles.flex1}
                    onPress={() => {
                      if (!client.phone) {
                        toast.error("Помилка", "Телефон не вказано");
                        return;
                      }
                      Linking.openURL(`tel:${client.phone}`).catch(() =>
                        toast.error("Помилка", "Не вдалося здійснити дзвінок"),
                      );
                    }}
                  >
                    <ButtonIcon as={PhoneIcon} size={14} />
                    <ButtonText>Дзвінок</ButtonText>
                  </SecondaryButton>
                </HStack>
              </VStack>
            </Card>
          ))}
        </VStack>
      )}

      {/* 5. PERSONAL NOTES */}
      {role === "lawyer" && (
        <Card
          variant="elevated"
          style={[
            styles.paleYellowNotesCard,
            {
              backgroundColor: isDark ? "#372E20" : "#FBF3DB",
              borderColor: isDark ? "#4B3F2B" : "#EEDCA3",
            },
          ]}
        >
          <VStack space="sm">
            <HStack style={styles.justifyBetween}>
              <Heading size="sm">Особисті нотатки</Heading>
              <PrimaryButton size="xs" onPress={onAddNote}>
                <ButtonText>+ Додати</ButtonText>
              </PrimaryButton>
            </HStack>

            <VStack space="xs" style={styles.notesStack}>
              {caseItem.notes.length === 0 ? (
                <Text size="xs" subtle>
                  Особистих нотаток по цій справі ще немає.
                </Text>
              ) : (
                caseItem.notes.map((note) => (
                  <Box
                    key={note.id}
                    style={[
                      styles.paleYellowNoteItem,
                      {
                        backgroundColor: isDark ? "#372E20" : "#FBF3DB",
                        borderLeftColor: "#CB912F",
                      },
                    ]}
                  >
                    <HStack style={styles.justifyBetween}>
                      <VStack space="2xs" style={styles.flex1}>
                        <Text size="xs" style={styles.noteText}>
                          {note.text}
                        </Text>
                        <Text size="2xs" subtle style={styles.noteDate}>
                          {note.createdAt}
                        </Text>
                      </VStack>

                      <TouchableOpacity
                        onPress={() => onEditNote(note)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={styles.editNoteBtn}
                      >
                        <EditIcon size={14} color="#2383E2" />
                      </TouchableOpacity>
                    </HStack>
                  </Box>
                ))
              )}
            </VStack>
          </VStack>
        </Card>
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
  caseNumberText: {
    color: BasePalette.dark.accent,
  },
  sectionButtonsRow: {
    width: "100%",
    marginBottom: 12,
  },
  sectionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 0,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  caseButtons: {
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  caseButtonIcon: {
    padding: 8,
    borderRadius: 100,
    backgroundColor: "#ffffff1f",
  },
  itemCountBadge: {
    backgroundColor: "#E9E9E718",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  itemCountText: {
    color: "#9B9A97",
  },

  stateCard: {
    marginBottom: 14,
  },
  stateText: {
    lineHeight: 22,
    fontWeight: "500",
  },
  clientSectionCard: {
    padding: 14,
    marginBottom: 14,
  },
  clientItemCard: {
    padding: 14,
  },
  actionButtonsRow: {
    marginTop: 8,
    width: "100%",
  },
  paleYellowNotesCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 16,
    borderCurve: "continuous",
  },
  notesStack: {
    marginTop: 6,
  },
  paleYellowNoteItem: {
    padding: 10,
    borderRadius: 12,
    borderCurve: "continuous",
    borderLeftWidth: 3,
    marginVertical: 4,
  },
  noteText: {
    lineHeight: 18,
  },
  noteDate: {
    marginTop: 4,
  },
  editNoteBtn: {
    padding: 6,
    marginLeft: 8,
    alignSelf: "center",
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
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
