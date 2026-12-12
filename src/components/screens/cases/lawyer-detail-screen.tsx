import {
  Avatar,
  ButtonIcon,
  ButtonText,
  Card,
  Divider,
  Heading,
  HStack,
  PrimaryButton,
  RelativeTime,
  SectionHeader,
  splitFullName,
  SubtleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { ChatIcon, MailIcon, PhoneIcon } from "@/components/ui/icons";
import type { UserProfile } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { CaseItem } from "@/data/mock-data";
import { Calendar, IdCard, MapPin, Scroll, Stamp } from "lucide-react-native";
import React from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

interface LawyerDetailScreenProps {
  lawyer: UserProfile;
  cases: CaseItem[];
  onOpenChat?: () => void;
  onOpenCaseDetail?: (caseId: string) => void;
}

export function LawyerDetailScreen({
  lawyer,
  cases,
  onOpenChat,
  onOpenCaseDetail,
}: LawyerDetailScreenProps) {
  const { isDark, colors } = useBaseTheme();
  const caseNumberColor = isDark ? "#4DA3FF" : colors.accent;
  const { firstName, lastName } = splitFullName(lawyer.name);

  const trimmedEmail = lawyer.email?.trim() ?? "";
  const trimmedPhone = lawyer.phone?.trim() ?? "";
  const trimmedAddress = lawyer.address?.trim() ?? "";
  const trimmedCertNumber = lawyer.certificateNumber?.trim() ?? "";
  const trimmedCertDate = lawyer.certificateDate?.trim() ?? "";
  const trimmedCertIssuedBy = lawyer.certificateIssuedBy?.trim() ?? "";

  const hasEmail = Boolean(trimmedEmail);
  const hasPhone = Boolean(trimmedPhone);
  const hasAddress = Boolean(trimmedAddress);
  const hasCertificate = Boolean(
    trimmedCertNumber || trimmedCertDate || trimmedCertIssuedBy,
  );

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="lg">
        {/* 1. LAWYER HEADER */}
        <HStack space="md" style={styles.lawyerHeader}>
          <Avatar
            firstName={firstName}
            lastName={lastName}
            size={64}
            colorIndex={lawyer.avatarColorIndex}
          />
          <VStack space="2xs" style={styles.flex1}>
            <Heading size="lg" weight="bold">
              {lawyer.name}
            </Heading>
            <Text size="sm" subtle>
              Адвокат
            </Text>
          </VStack>
        </HStack>

        <HStack space="md" style={styles.actionButtonsRow}>
          <PrimaryButton
            size="md"
            style={styles.flex1}
            onPress={() => {
              if (onOpenChat) {
                onOpenChat();
              } else {
                toast.info("Чат", `Відкриття чату з ${lawyer.name}`);
              }
            }}
          >
            <ButtonIcon as={ChatIcon} size={14} />
            <ButtonText>Чат</ButtonText>
          </PrimaryButton>

          <SubtleButton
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
          </SubtleButton>

          {hasPhone ? (
            <PrimaryButton
              size="md"
              style={({ pressed }) => ({
                flex: 1,
                backgroundColor: isDark
                  ? pressed
                    ? "#129B56"
                    : "#16B364"
                  : pressed
                    ? "#15803D"
                    : "#16A34A",
              })}
              onPress={() => {
                Linking.openURL(`tel:${trimmedPhone}`).catch(() =>
                  toast.error("Помилка", "Не вдалося здійснити дзвінок"),
                );
              }}
            >
              <ButtonIcon as={PhoneIcon} size={14} color="#FFFFFF" />
              <ButtonText style={styles.callButtonText}>Дзвінок</ButtonText>
            </PrimaryButton>
          ) : (
            <SubtleButton size="md" style={styles.flex1} isDisabled>
              <ButtonIcon as={PhoneIcon} size={14} />
              <ButtonText>Дзвінок</ButtonText>
            </SubtleButton>
          )}
        </HStack>

        {/* 2. CONTACT INFO */}
        <VStack space="xs">
          <SectionHeader title="Контактна інформація" />
          <Card variant="elevated" style={styles.contactCard}>
            <VStack space="sm">
              <HStack style={styles.infoRow}>
                <HStack space="sm" style={styles.rowLabelGroup}>
                  <PhoneIcon size={16} color={colors.textSecondary} />
                  <Text size="sm" subtle>
                    Телефон
                  </Text>
                </HStack>
                <Text size="sm" weight="semibold" style={styles.rowValue}>
                  {trimmedPhone || "Не вказано"}
                </Text>
              </HStack>

              <Divider />

              <HStack style={styles.infoRow}>
                <HStack space="sm" style={styles.rowLabelGroup}>
                  <MailIcon size={16} color={colors.textSecondary} />
                  <Text size="sm" subtle>
                    Email
                  </Text>
                </HStack>
                <Text size="sm" weight="semibold" style={styles.rowValue}>
                  {trimmedEmail || "Не вказано"}
                </Text>
              </HStack>

              {hasAddress && (
                <>
                  <Divider />
                  <HStack style={styles.infoRow}>
                    <HStack space="sm" style={styles.rowLabelGroup}>
                      <MapPin size={16} color={colors.textSecondary} />
                      <Text size="sm" subtle>
                        Адреса
                      </Text>
                    </HStack>
                    <Text size="sm" weight="semibold" style={styles.rowValue}>
                      {trimmedAddress}
                    </Text>
                  </HStack>
                </>
              )}
            </VStack>
          </Card>
        </VStack>

        {/* 3. LAWYER CERTIFICATE */}
        {hasCertificate && (
          <VStack space="xs">
            <SectionHeader title="Свідоцтво адвоката" />
            <Card variant="elevated" style={styles.contactCard}>
              <VStack space="sm">
                <HStack style={styles.infoRow}>
                  <HStack space="sm" style={styles.rowLabelGroup}>
                    <IdCard size={16} color={colors.textSecondary} />
                    <Text size="sm" subtle>
                      Номер
                    </Text>
                  </HStack>
                  <Text size="sm" weight="semibold" style={styles.rowValue}>
                    {trimmedCertNumber || "—"}
                  </Text>
                </HStack>

                <Divider />

                <HStack style={styles.infoRow}>
                  <HStack space="sm" style={styles.rowLabelGroup}>
                    <Calendar size={16} color={colors.textSecondary} />
                    <Text size="sm" subtle>
                      Дата видачі
                    </Text>
                  </HStack>
                  <Text size="sm" weight="semibold" style={styles.rowValue}>
                    {trimmedCertDate || "—"}
                  </Text>
                </HStack>

                <Divider />

                <HStack style={styles.infoRow}>
                  <HStack space="sm" style={styles.rowLabelGroup}>
                    <Stamp size={16} color={colors.textSecondary} />
                    <Text size="sm" subtle>
                      Ким видано
                    </Text>
                  </HStack>
                  <Text size="sm" weight="semibold" style={styles.rowValue}>
                    {trimmedCertIssuedBy || "—"}
                  </Text>
                </HStack>
              </VStack>
            </Card>
          </VStack>
        )}

        {/* 4. SHARED CASES */}
        <VStack space="xs">
          <SectionHeader title={`Спільні справи (${cases.length})`} />

          {cases.length === 0 ? (
            <Card variant="elevated">
              <Text size="sm" subtle style={styles.emptyText}>
                У вас ще немає спільних справ.
              </Text>
            </Card>
          ) : (
            <VStack space="md">
              {cases.map((c) => {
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  lawyerHeader: {
    alignItems: "center",
    paddingVertical: 4,
  },
  contactCard: {
    padding: 16,
  },
  rowLabelGroup: {
    alignItems: "center",
    flexShrink: 0,
  },
  rowValue: {
    flex: 1,
    textAlign: "right",
  },
  infoRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
    gap: 12,
  },
  actionButtonsRow: {
    marginTop: 6,
    width: "100%",
  },
  flex1: {
    flex: 1,
  },
  callButtonText: {
    color: "#FFFFFF",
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
