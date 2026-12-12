import {
  Avatar,
  Card,
  getAvatarPaletteColor,
  Heading,
  HStack,
  ScreenTransition,
  SectionHeader,
  splitFullName,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { useRole } from "@/context/role-context";
import { BankTemplate } from "@/lib/bank-templates";
import {
  Bell,
  ChevronRight,
  Contact,
  IdCard,
  Landmark,
  LogOut,
  Settings,
  Shield,
} from "lucide-react-native";
import React, { useId, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import {
  BankingSettingsScreen,
  BankTemplateFormScreen,
} from "./settings/banking-settings-screen";
import {
  CertificateSettingsScreen,
  EditCertificateSettingsScreen,
} from "./settings/certificate-settings-screen";
import {
  ContactSettingsScreen,
  EditContactSettingsScreen,
} from "./settings/contact-settings-screen";
import { GeneralSettingsScreen } from "./settings/general-settings-screen";
import { NotificationsSettingsScreen } from "./settings/notifications-settings-screen";
import { SecuritySettingsScreen } from "./settings/security-settings-screen";

export type SettingsSubScreen =
  | "certificate"
  | "certificate-edit"
  | "contacts"
  | "contacts-edit"
  | "banking"
  | "banking-create"
  | "banking-edit"
  | "general"
  | "security"
  | "notifications"
  | null;

interface AccountSettingsScreenProps {
  onBack: () => void;
  onSwitchRole: () => void;
  activeSubScreen: SettingsSubScreen;
  onSelectSubScreen: (subScreen: SettingsSubScreen) => void;
  editTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

const AVATAR_SIZE = 112;
const RING_DIAMETER = 130;
const GLOW_CANVAS = 184;

export function AccountSettingsScreen({
  onSwitchRole,
  activeSubScreen,
  onSelectSubScreen,
  editTriggerRef,
}: AccountSettingsScreenProps) {
  const { role, user, signOut } = useRole();
  const { isDark, colors } = useBaseTheme();
  const glowId = useId();
  const [editingBankTemplate, setEditingBankTemplate] =
    useState<BankTemplate | null>(null);

  if (activeSubScreen === "certificate") {
    return (
      <ScreenTransition group="settings" depth={1} screenKey="certificate">
        <CertificateSettingsScreen />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "certificate-edit") {
    return (
      <ScreenTransition group="settings" depth={2} screenKey="certificate-edit">
        <EditCertificateSettingsScreen
          onSaved={() => onSelectSubScreen("certificate")}
          submitRef={editTriggerRef}
        />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "contacts") {
    return (
      <ScreenTransition group="settings" depth={1} screenKey="contacts">
        <ContactSettingsScreen />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "contacts-edit") {
    return (
      <ScreenTransition group="settings" depth={2} screenKey="contacts-edit">
        <EditContactSettingsScreen
          onSaved={() => onSelectSubScreen("contacts")}
          submitRef={editTriggerRef}
        />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "banking") {
    return (
      <ScreenTransition group="settings" depth={1} screenKey="banking">
        <BankingSettingsScreen
          onCreate={() => {
            setEditingBankTemplate(null);
            onSelectSubScreen("banking-create");
          }}
          onEdit={(tpl) => {
            setEditingBankTemplate(tpl);
            onSelectSubScreen("banking-edit");
          }}
        />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "banking-create") {
    return (
      <ScreenTransition group="settings" depth={2} screenKey="banking-create">
        <BankTemplateFormScreen
          template={null}
          onDone={() => {
            setEditingBankTemplate(null);
            onSelectSubScreen("banking");
          }}
          submitRef={editTriggerRef}
        />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "banking-edit") {
    return (
      <ScreenTransition group="settings" depth={2} screenKey="banking-edit">
        <BankTemplateFormScreen
          template={editingBankTemplate}
          onDone={() => {
            setEditingBankTemplate(null);
            onSelectSubScreen("banking");
          }}
          submitRef={editTriggerRef}
        />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "general") {
    return (
      <ScreenTransition group="settings" depth={1} screenKey="general">
        <GeneralSettingsScreen onSwitchRole={onSwitchRole} />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "security") {
    return (
      <ScreenTransition group="settings" depth={1} screenKey="security">
        <SecuritySettingsScreen />
      </ScreenTransition>
    );
  }

  if (activeSubScreen === "notifications") {
    return (
      <ScreenTransition group="settings" depth={1} screenKey="notifications">
        <NotificationsSettingsScreen />
      </ScreenTransition>
    );
  }

  const profileName = user?.name ?? "";
  const { firstName, lastName } = splitFullName(profileName);
  const avatarColor = getAvatarPaletteColor(user?.avatarColorIndex, isDark);
  const statusLabel =
    role === "lawyer" ? "Практикуючий адвокат" : "Активний довіритель";

  const handleLogout = () => {
    void signOut();
  };

  return (
    <ScreenTransition group="settings" depth={0} screenKey="settings-root">
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {/* Hero / Avatar Zone */}
      <View style={styles.heroSection}>
        <View style={styles.avatarRingStage}>
          <Svg
            width={GLOW_CANVAS}
            height={GLOW_CANVAS}
            style={styles.avatarGlowSvg}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id={glowId} cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop
                  offset="35%"
                  stopColor={avatarColor.start}
                  stopOpacity={isDark ? 0.34 : 0.22}
                />
                <Stop
                  offset="70%"
                  stopColor={avatarColor.end}
                  stopOpacity={isDark ? 0.1 : 0.06}
                />
                <Stop
                  offset="100%"
                  stopColor={avatarColor.end}
                  stopOpacity={0}
                />
              </RadialGradient>
            </Defs>
            <Rect
              width={GLOW_CANVAS}
              height={GLOW_CANVAS}
              fill={`url(#${glowId})`}
            />
            <Circle
              cx={GLOW_CANVAS / 2}
              cy={GLOW_CANVAS / 2}
              r={RING_DIAMETER / 2}
              fill="none"
              stroke={avatarColor.start}
              strokeWidth={2}
              strokeOpacity={isDark ? 0.65 : 0.55}
            />
          </Svg>

          <Avatar
            firstName={firstName}
            lastName={lastName}
            size={AVATAR_SIZE}
            colorIndex={user?.avatarColorIndex}
            style={{
              borderWidth: 1.5,
              borderColor: `${avatarColor.start}80`,
            }}
          />
        </View>

        <Heading size="lg" weight="bold" style={styles.heroName}>
          {profileName}
        </Heading>

        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: colors.card,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: avatarColor.start }]}
          />
          <Text size="xs" weight="medium" subtle>
            {statusLabel}
          </Text>
        </View>
      </View>

      {/* Profile Data */}
      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Профіль" />
        <Card variant="elevated" style={styles.groupedCard}>
          {role === "lawyer" && (
            <>
              <TouchableOpacity
                onPress={() => onSelectSubScreen("certificate")}
                activeOpacity={0.7}
                style={styles.navRow}
              >
                <HStack space="sm" style={styles.rowLabelGroup}>
                  <IdCard
                    size={18}
                    color={colors.textSecondary}
                    strokeWidth={1.75}
                  />
                  <Text size="sm" weight="medium">
                    Свідоцтво адвоката
                  </Text>
                </HStack>
                <ChevronRight
                  size={18}
                  color={colors.textTertiary}
                  strokeWidth={1.75}
                />
              </TouchableOpacity>
              <View
                style={[styles.separator, { backgroundColor: colors.border }]}
              />
            </>
          )}

          <TouchableOpacity
            onPress={() => onSelectSubScreen("contacts")}
            activeOpacity={0.7}
            style={styles.navRow}
          >
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Contact
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" weight="medium">
                Контактна інформація
              </Text>
            </HStack>
            <ChevronRight
              size={18}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </TouchableOpacity>

          {role === "lawyer" && (
            <>
              <View
                style={[styles.separator, { backgroundColor: colors.border }]}
              />
              <TouchableOpacity
                onPress={() => onSelectSubScreen("banking")}
                activeOpacity={0.7}
                style={styles.navRow}
              >
                <HStack space="sm" style={styles.rowLabelGroup}>
                  <Landmark
                    size={18}
                    color={colors.textSecondary}
                    strokeWidth={1.75}
                  />
                  <Text size="sm" weight="medium">
                    Банківські реквізити
                  </Text>
                </HStack>
                <ChevronRight
                  size={18}
                  color={colors.textTertiary}
                  strokeWidth={1.75}
                />
              </TouchableOpacity>
            </>
          )}
        </Card>
      </VStack>

      {/* Management */}
      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Керування" />
        <Card variant="elevated" style={styles.groupedCard}>
          <TouchableOpacity
            onPress={() => onSelectSubScreen("general")}
            activeOpacity={0.7}
            style={styles.navRow}
          >
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Settings
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" weight="medium">
                Загальні
              </Text>
            </HStack>
            <ChevronRight
              size={18}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </TouchableOpacity>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <TouchableOpacity
            onPress={() => onSelectSubScreen("security")}
            activeOpacity={0.7}
            style={styles.navRow}
          >
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Shield
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" weight="medium">
                Безпека та пароль
              </Text>
            </HStack>
            <ChevronRight
              size={18}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </TouchableOpacity>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <TouchableOpacity
            onPress={() => onSelectSubScreen("notifications")}
            activeOpacity={0.7}
            style={styles.navRow}
          >
            <HStack space="sm" style={styles.rowLabelGroup}>
              <Bell size={18} color={colors.textSecondary} strokeWidth={1.75} />
              <Text size="sm" weight="medium">
                Сповіщення
              </Text>
            </HStack>
            <ChevronRight
              size={18}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </TouchableOpacity>
        </Card>
      </VStack>

      {/* Sign Out Button */}
      <Card variant="elevated" style={styles.groupedCard}>
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.7}
          style={styles.logoutRow}
        >
          <HStack space="sm" style={styles.rowLabelGroup}>
            <LogOut
              size={18}
              color={colors.tags.error.text}
              strokeWidth={1.75}
            />
            <Text
              size="sm"
              weight="semibold"
              style={{ color: colors.tags.error.text }}
            >
              Вийти з кабінету
            </Text>
          </HStack>
        </TouchableOpacity>
      </Card>
    </ScrollView>
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 28,
  },
  avatarRingStage: {
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarGlowSvg: {
    position: "absolute",
    top: (RING_DIAMETER - GLOW_CANVAS) / 2,
    left: (RING_DIAMETER - GLOW_CANVAS) / 2,
  },
  heroName: {
    marginTop: 18,
    textAlign: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  section: {
    marginBottom: 22,
  },
  groupedCard: {
    padding: 0,
    overflow: "hidden",
  },
  navRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  logoutRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowLabelGroup: {
    alignItems: "center",
    flexShrink: 0,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
});
