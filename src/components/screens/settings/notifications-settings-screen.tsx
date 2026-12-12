import {
  Card,
  HStack,
  SectionHeader,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import {
  Bell,
  Calendar,
  CheckSquare,
  ChevronRight,
  MessageSquare,
  Receipt,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";

const NOTIFICATION_PREFS_KEY = "mylawyer_notification_prefs_v1";

interface NotificationPrefs {
  hearings: boolean;
  messages: boolean;
  tasks: boolean;
  invoices: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  hearings: true,
  messages: true,
  tasks: true,
  invoices: true,
};

export function NotificationsSettingsScreen() {
  const { colors } = useBaseTheme();
  const [permissionStatus, setPermissionStatus] = useState<string>("unknown");
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (Platform.OS !== "web") {
        try {
          const { status } = await Notifications.getPermissionsAsync();
          if (mounted) setPermissionStatus(status);
        } catch {
          if (mounted) setPermissionStatus("unknown");
        }
        try {
          const saved = await SecureStore.getItemAsync(NOTIFICATION_PREFS_KEY);
          if (saved && mounted) {
            const parsed = JSON.parse(saved) as Partial<NotificationPrefs>;
            setPrefs({ ...DEFAULT_PREFS, ...parsed });
          }
        } catch {
          // Ignore storage read errors
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const updatePref = (key: keyof NotificationPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    if (Platform.OS !== "web") {
      void SecureStore.setItemAsync(
        NOTIFICATION_PREFS_KEY,
        JSON.stringify(next),
      ).catch(() => {});
    }
  };

  const handleOpenSystemSettings = () => {
    void Linking.openSettings();
  };

  const permissionLabel =
    permissionStatus === "granted"
      ? "Увімкнено"
      : permissionStatus === "denied"
        ? "Вимкнено в системі"
        : "Не налаштовано";

  const rows: {
    key: keyof NotificationPrefs;
    label: string;
    description: string;
    Icon: React.ComponentType<{
      size?: number;
      color?: string;
      strokeWidth?: number;
    }>;
  }[] = [
    {
      key: "hearings",
      label: "Судові засідання",
      description: "Нагадування про заплановані засідання",
      Icon: Calendar,
    },
    {
      key: "messages",
      label: "Повідомлення",
      description: "Нові повідомлення у чатах по справах",
      Icon: MessageSquare,
    },
    {
      key: "tasks",
      label: "Завдання",
      description: "Дедлайни та оновлення статусів завдань",
      Icon: CheckSquare,
    },
    {
      key: "invoices",
      label: "Рахунки",
      description: "Виставлені рахунки та підтвердження оплат",
      Icon: Receipt,
    },
  ];

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Системний доступ" />
        <Card variant="elevated" style={styles.groupedCard}>
          <TouchableOpacity
            onPress={handleOpenSystemSettings}
            activeOpacity={0.7}
            style={styles.navRow}
          >
            <HStack space="sm" style={styles.rowLeft}>
              <Bell size={18} color={colors.textSecondary} strokeWidth={1.75} />
              <VStack space="2xs" style={styles.flex1}>
                <Text size="sm" weight="medium">
                  Push-сповіщення
                </Text>
                <Text size="2xs" subtle>
                  Статус: {permissionLabel}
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

      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Категорії сповіщень" />
        <Card variant="elevated" style={styles.groupedCard}>
          {rows.map((row, idx) => {
            const Icon = row.Icon;
            return (
              <View key={row.key}>
                {idx > 0 && (
                  <View
                    style={[
                      styles.separator,
                      { backgroundColor: colors.border },
                    ]}
                  />
                )}
                <HStack style={styles.toggleRow}>
                  <HStack space="sm" style={styles.rowLeft}>
                    <Icon
                      size={18}
                      color={colors.textSecondary}
                      strokeWidth={1.75}
                    />
                    <VStack space="2xs" style={styles.flex1}>
                      <Text size="sm" weight="medium">
                        {row.label}
                      </Text>
                      <Text size="2xs" subtle>
                        {row.description}
                      </Text>
                    </VStack>
                  </HStack>
                  <Switch
                    value={prefs[row.key]}
                    onValueChange={(val) => updatePref(row.key, val)}
                  />
                </HStack>
              </View>
            );
          })}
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
  groupedCard: {
    padding: 0,
    overflow: "hidden",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  toggleRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowLeft: {
    alignItems: "center",
    flex: 1,
    paddingRight: 10,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
  flex1: {
    flex: 1,
  },
});
