import {
  Avatar,
  Badge,
  BadgeText,
  ButtonIcon,
  ButtonText,
  Card,
  Divider,
  Heading,
  HStack,
  Input,
  ModalSheet,
  PopoverMenu,
  PrimaryButton,
  RelativeTime,
  SecondaryButton,
  SectionHeader,
  splitFullName,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChatIcon, MailIcon, PhoneIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseItem, ClientContact } from "@/data/mock-data";
import { Pencil, Scroll, ShieldCheck, ShieldOff } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

interface ClientDetailScreenProps {
  client: ClientContact;
  cases: CaseItem[];
  moreTriggerRef?: React.MutableRefObject<(() => void) | null>;
  onClientBlocked?: () => void;
  onClientRestored?: () => void;
  onOpenChatWithClient?: (clientId: string) => void;
  onOpenCaseDetail?: (caseId: string) => void;
}

export function ClientDetailScreen({
  client,
  cases,
  moreTriggerRef,
  onClientBlocked,
  onClientRestored,
  onOpenChatWithClient,
  onOpenCaseDetail,
}: ClientDetailScreenProps) {
  const { updateClientPrivateLabel, manageClientAccess } = useAppData();
  const { isDark, colors } = useBaseTheme();
  const caseNumberColor = isDark ? "#4DA3FF" : colors.accent;
  const { firstName, lastName } = splitFullName(client.name);
  const isRestricted = Boolean(client.isAccessRestricted);
  const trimmedEmail = client.email?.trim() ?? "";
  const trimmedPhone = client.phone?.trim() ?? "";
  const hasEmail = Boolean(trimmedEmail);
  const hasPhone = Boolean(trimmedPhone);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLabelModalOpen, setIsLabelModalOpen] = useState(false);
  const [draftLabel, setDraftLabel] = useState(client.privateLabel ?? "");
  const [isSavingLabel, setIsSavingLabel] = useState(false);

  const openLabelModal = useCallback(() => {
    setDraftLabel(client.privateLabel ?? "");
    setIsLabelModalOpen(true);
  }, [client.privateLabel]);

  const handleBlockClient = useCallback(() => {
    Alert.alert(
      "Обмежити доступ?",
      `Клієнт ${client.name} втратить доступ до кабінету та справ у цьому просторі.`,
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Обмежити доступ",
          style: "destructive",
          onPress: async () => {
            const res = await manageClientAccess(client.id, "block");
            if (res.error) {
              toast.error("Помилка", res.error);
              return;
            }
            toast.success(
              "Доступ обмежено",
              `Доступ для ${client.name} закрито`,
            );
            onClientBlocked?.();
          },
        },
      ],
    );
  }, [client.id, client.name, manageClientAccess, onClientBlocked]);

  const handleRestoreClient = useCallback(() => {
    Alert.alert(
      "Відновити доступ?",
      `Клієнт ${client.name} знову отримає доступ до кабінету та справ у цьому просторі.`,
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Відновити доступ",
          onPress: async () => {
            const res = await manageClientAccess(client.id, "restore");
            if (res.error) {
              toast.error("Помилка", res.error);
              return;
            }
            toast.success(
              "Доступ відновлено",
              `Доступ для ${client.name} відновлено`,
            );
            onClientRestored?.();
          },
        },
      ],
    );
  }, [client.id, client.name, manageClientAccess, onClientRestored]);

  useEffect(() => {
    if (!moreTriggerRef) return;
    moreTriggerRef.current = () => {
      setIsMenuOpen(true);
    };
  }, [moreTriggerRef]);

  const handleSavePrivateLabel = async () => {
    if (isSavingLabel) return;
    setIsSavingLabel(true);
    try {
      const trimmed = draftLabel.trim();
      const result = await updateClientPrivateLabel(client.id, trimmed);
      if (result.error) {
        toast.error("Помилка", result.error);
        return;
      }
      setIsLabelModalOpen(false);
      toast.success(
        "Збережено",
        trimmed ? "Приватний підпис оновлено" : "Приватний підпис видалено",
      );
    } finally {
      setIsSavingLabel(false);
    }
  };

  const clientCases = cases.filter(
    (c) =>
      c.clientId === client.id ||
      c.clientIds.includes(client.id) ||
      c.clientName.toLowerCase() === client.name.toLowerCase() ||
      (client.activeCaseNumber && c.caseNumber === client.activeCaseNumber),
  );

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="lg">
        {/* 1. CLIENT HEADER */}
        <HStack space="md" style={styles.clientHeader}>
          <Avatar
            firstName={firstName}
            lastName={lastName}
            size={64}
            colorIndex={client.avatarColorIndex}
          />
          <VStack space="2xs" style={styles.flex1}>
            <Heading size="lg" weight="bold">
              {client.name}
            </Heading>
            {client.privateLabel ? (
              <Text size="sm" subtle>
                {client.privateLabel}
              </Text>
            ) : null}
            {isRestricted && (
              <Badge action="error" style={styles.restrictedBadge}>
                <ShieldOff size={12} color={colors.tags.error.text} />
                <BadgeText action="error" style={styles.restrictedBadgeText}>
                  Доступ обмежено
                </BadgeText>
              </Badge>
            )}
          </VStack>
        </HStack>

        <HStack space="md" style={styles.actionButtonsRow}>
          <PrimaryButton
            size="md"
            style={styles.flex1}
            onPress={() => {
              if (onOpenChatWithClient) {
                onOpenChatWithClient(client.id);
              } else {
                toast.info("Чат", `Відкриття чату з ${client.name}`);
              }
            }}
          >
            <ButtonIcon as={ChatIcon} size={14} />
            <ButtonText>Чат</ButtonText>
          </PrimaryButton>

          <SecondaryButton
            size="md"
            style={styles.flex1}
            isDisabled={!hasEmail}
            onPress={() => {
              if (!hasEmail) {
                toast.error("Помилка", "Email не вказано");
                return;
              }
              Linking.openURL(`mailto:${trimmedEmail}`).catch(() =>
                toast.error("Помилка", "Не вдалося відкрити поштовий клієнт"),
              );
            }}
          >
            <ButtonIcon as={MailIcon} size={14} />
            <ButtonText>Email</ButtonText>
          </SecondaryButton>

          <SecondaryButton
            size="md"
            style={styles.flex1}
            isDisabled={!hasPhone}
            onPress={() => {
              if (!hasPhone) {
                toast.error("Помилка", "Телефон не вказано");
                return;
              }
              Linking.openURL(`tel:${trimmedPhone}`).catch(() =>
                toast.error("Помилка", "Не вдалося здійснити дзвінок"),
              );
            }}
          >
            <ButtonIcon as={PhoneIcon} size={14} />
            <ButtonText>Дзвінок</ButtonText>
          </SecondaryButton>
        </HStack>

        {/* 2. CONTACT INFO */}
        <VStack space="xs">
          <SectionHeader title="Контактна інформація" />
          <Card variant="elevated" style={styles.contactCard}>
            <VStack space="sm">
              <HStack style={styles.infoRow}>
                <HStack space="sm" style={styles.alignCenter}>
                  <PhoneIcon size={16} color={colors.textSecondary} />
                  <Text size="sm" subtle>
                    Телефон
                  </Text>
                </HStack>
                <Text size="sm" weight="semibold">
                  {client.phone || "Не вказано"}
                </Text>
              </HStack>

              <Divider />

              <HStack style={styles.infoRow}>
                <HStack space="sm" style={styles.alignCenter}>
                  <MailIcon size={16} color={colors.textSecondary} />
                  <Text size="sm" subtle>
                    Email
                  </Text>
                </HStack>
                <Text size="sm" weight="semibold">
                  {client.email || "Не вказано"}
                </Text>
              </HStack>
            </VStack>
          </Card>
        </VStack>

        {/* 3. CLIENT CASES */}
        <VStack space="xs">
          <SectionHeader title={`Справи клієнта (${clientCases.length})`} />

          {clientCases.length === 0 ? (
            <Card variant="elevated">
              <Text size="sm" subtle style={styles.emptyText}>
                У цього клієнта ще немає закріплених справ.
              </Text>
            </Card>
          ) : (
            <VStack space="md">
              {clientCases.map((c) => {
                const isArchived = c.status === "Закрита";
                return (
                  <TouchableOpacity
                    key={c.id}
                    activeOpacity={0.7}
                    onPress={() => onOpenCaseDetail?.(c.id)}
                  >
                    <Card
                      variant="elevated"
                      style={[
                        styles.caseCard,
                        isArchived && styles.archivedCard,
                      ]}
                    >
                      <VStack space="xs">
                        <View style={styles.caseNumberRow}>
                          <Scroll size={14} color={caseNumberColor} />
                          <Text
                            size="xs"
                            weight="semibold"
                            style={{ color: caseNumberColor }}
                          >
                            № {c.caseNumber}
                          </Text>
                          <Text style={styles.time} size="xs">
                            • Оновлено
                          </Text>
                          <RelativeTime
                            date={c.stateUpdatedAtIso ?? c.stateUpdatedAt}
                            prefix=""
                            style={styles.time}
                            size="xs"
                          />
                        </View>
                        <View
                          style={[
                            styles.caseDivider,
                            { backgroundColor: colors.borderStrong },
                          ]}
                        />

                        <Heading size="md">{c.title}</Heading>

                        {Boolean(c.currentPublicState) && (
                          <Text
                            size="xs"
                            subtle
                            numberOfLines={2}
                            style={styles.stateText}
                          >
                            {c.currentPublicState}
                          </Text>
                        )}
                      </VStack>
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </VStack>
          )}
        </VStack>
      </VStack>

      <PopoverMenu
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        title="Клієнт"
        items={[
          {
            id: "private-label",
            label: client.privateLabel
              ? "Змінити приватний підпис"
              : "Додати приватний підпис",
            iconComponent: Pencil,
            onPress: openLabelModal,
          },
          isRestricted
            ? {
                id: "restore-access",
                label: "Відновити доступ",
                iconComponent: ShieldCheck,
                onPress: handleRestoreClient,
              }
            : {
                id: "block-access",
                label: "Обмежити доступ",
                iconComponent: ShieldOff,
                destructive: true,
                onPress: handleBlockClient,
              },
        ]}
      />

      <ModalSheet
        visible={isLabelModalOpen}
        onClose={() => setIsLabelModalOpen(false)}
        title={
          client.privateLabel
            ? "Редагувати приватний підпис"
            : "Додати приватний підпис"
        }
        footer={
          <>
            <SecondaryButton
              size="sm"
              onPress={() => setIsLabelModalOpen(false)}
            >
              <ButtonText>Скасувати</ButtonText>
            </SecondaryButton>
            <PrimaryButton
              size="sm"
              isLoading={isSavingLabel}
              onPress={() => void handleSavePrivateLabel()}
            >
              <ButtonText>Зберегти</ButtonText>
            </PrimaryButton>
          </>
        }
      >
        <Text size="xs" subtle>
          Цей підпис бачите тільки ви. Залиште поле порожнім, щоб видалити
          підпис.
        </Text>
        <Input
          label="Приватний підпис"
          placeholder="Наприклад: Директор, рекомендація від..."
          maxLength={200}
          value={draftLabel}
          onChangeText={setDraftLabel}
        />
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  clientHeader: {
    alignItems: "center",
    paddingVertical: 4,
  },
  restrictedBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  restrictedBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  contactCard: {
    padding: 16,
  },
  alignCenter: {
    alignItems: "center",
  },
  infoRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
  },
  actionButtonsRow: {
    marginTop: 6,
    width: "100%",
  },
  flex1: {
    flex: 1,
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: 12,
  },
  caseCard: {
    padding: 16,
  },
  archivedCard: {
    opacity: 0.75,
  },
  caseNumberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  time: {
    fontWeight: "bold",
    opacity: 0.35,
  },
  caseDivider: {
    height: 1,
    width: "100%",
    opacity: 0.5,
    marginTop: 8,
    marginBottom: 8,
  },
  stateText: {
    lineHeight: 18,
    marginBottom: 4,
  },
});
