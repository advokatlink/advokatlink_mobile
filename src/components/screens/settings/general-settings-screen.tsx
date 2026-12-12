import {
  Card,
  HStack,
  SectionHeader,
  SegmentedControl,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { APP_NAME, APP_VERSION } from "@/constants/app";
import { useRole } from "@/context/role-context";
import {
  ChevronRight,
  Info,
  Palette,
  RefreshCw,
} from "lucide-react-native";
import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

interface GeneralSettingsScreenProps {
  onSwitchRole: () => void;
}

export function GeneralSettingsScreen({
  onSwitchRole,
}: GeneralSettingsScreenProps) {
  const { isDemoMode } = useRole();
  const { colors, themePreference, setThemePreference } = useBaseTheme();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Зовнішній вигляд" />
        <Card variant="elevated" style={styles.card}>
          <VStack space="sm">
            <HStack space="sm" style={styles.rowHeader}>
              <Palette
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text size="sm" weight="semibold">
                Тема оформлення
              </Text>
            </HStack>
            <SegmentedControl
              options={[
                { value: "system", label: "Системна" },
                { value: "light", label: "Світла" },
                { value: "dark", label: "Темна" },
              ]}
              value={themePreference}
              onChange={setThemePreference}
            />
          </VStack>
        </Card>
      </VStack>

      {isDemoMode && (
        <VStack space="xs" style={styles.section}>
          <SectionHeader title="Демо-режим" />
          <Card variant="elevated" style={styles.groupedCard}>
            <TouchableOpacity
              onPress={onSwitchRole}
              activeOpacity={0.7}
              style={styles.navRow}
            >
              <HStack space="sm" style={styles.navRowLeft}>
                <RefreshCw
                  size={18}
                  color={colors.textSecondary}
                  strokeWidth={1.75}
                />
                <VStack space="2xs" style={styles.flex1}>
                  <Text size="sm" weight="medium">
                    Змінити тестову роль
                  </Text>
                  <Text size="2xs" subtle>
                    Перемкнутися між кабінетом Адвоката та Клієнта
                  </Text>
                </VStack>
              </HStack>
              <ChevronRight
                size={18}
                color={colors.textTertiary}
                strokeWidth={1.75}
              />
            </TouchableOpacity>
          </Card>
        </VStack>
      )}

      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Про застосунок" />
        <Card variant="elevated" style={styles.groupedCard}>
          <HStack style={styles.infoRow}>
            <HStack space="sm" style={styles.rowHeader}>
              <Info size={18} color={colors.textSecondary} strokeWidth={1.75} />
              <Text size="sm" subtle>
                Застосунок
              </Text>
            </HStack>
            <Text size="sm" weight="semibold">
              {APP_NAME}
            </Text>
          </HStack>
          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />
          <HStack style={styles.infoRow}>
            <Text size="sm" subtle style={styles.indentedLabel}>
              Версія
            </Text>
            <Text size="sm" weight="semibold">
              v{APP_VERSION}
            </Text>
          </HStack>
        </Card>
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
  section: {
    marginBottom: 20,
  },
  card: {
    padding: 14,
  },
  groupedCard: {
    padding: 0,
    overflow: "hidden",
  },
  rowHeader: {
    alignItems: "center",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  navRowLeft: {
    alignItems: "center",
    flex: 1,
    paddingRight: 8,
  },
  infoRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  indentedLabel: {
    paddingLeft: 26,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
  flex1: {
    flex: 1,
  },
});
