import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getBaseColors } from "@/constants/theme";
import { useGluestack } from "./ui/gluestack-ui-provider";
import {
  CatalogIcon,
  CheckSquareIcon,
  HomeIcon,
  ScrollIcon,
  UserIcon,
} from "./ui/icons";
import { Text } from "./ui/text";

export type AppTabKey =
  | "timeline"
  | "messages"
  | "clients"
  | "cases"
  | "invoices"
  | "tasks"
  | "services";

interface TabItemConfig {
  key: AppTabKey;
  label: string;
  iconComponent: React.ComponentType<{ size?: number; color?: string }>;
  badge?: number;
}

interface TabBarProps {
  activeTab: AppTabKey;
  onTabChange: (tab: AppTabKey) => void;
  unreadCount?: number;
  role?: "lawyer" | "client" | null;
}

export const LAWYER_TABS: TabItemConfig[] = [
  { key: "timeline", label: "Головна", iconComponent: HomeIcon },
  { key: "cases", label: "Справи", iconComponent: ScrollIcon },
  { key: "clients", label: "Клієнти", iconComponent: UserIcon },
  { key: "services", label: "Послуги", iconComponent: CatalogIcon },
  { key: "tasks", label: "Завдання", iconComponent: CheckSquareIcon },
];

export const CLIENT_TABS: TabItemConfig[] = [
  { key: "timeline", label: "Головна", iconComponent: HomeIcon },
  { key: "cases", label: "Справи", iconComponent: ScrollIcon },
  { key: "clients", label: "Клієнти", iconComponent: UserIcon },
  { key: "services", label: "Послуги", iconComponent: CatalogIcon },
  { key: "tasks", label: "Завдання", iconComponent: CheckSquareIcon },
];

export function CommonTabBar({
  tabs,
  activeTab,
  onTabChange,
}: {
  tabs: TabItemConfig[];
  activeTab: AppTabKey;
  onTabChange: (tab: AppTabKey) => void;
}) {
  const { colorMode } = useGluestack();
  const c = getBaseColors(colorMode === "dark");
  const insets = useSafeAreaInsets();

  const activeColor = c.text;
  const activeAccentColor = c.accent;
  const inactiveColor = c.textTertiary;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: c.bg,
          borderTopColor: c.border,
          paddingBottom: Math.max(insets.bottom, 6),
          height: 60 + Math.max(insets.bottom, 6),
        },
      ]}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const Icon = tab.iconComponent;

        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onTabChange(tab.key)}
            activeOpacity={0.7}
            style={[
              styles.tabButton,
              { borderTopColor: isActive ? activeAccentColor : "transparent" },
            ]}
          >
            <View style={styles.iconContainer}>
              <Icon
                size={22}
                color={isActive ? activeAccentColor : inactiveColor}
              />
              {Boolean(tab.badge && tab.badge > 0) && (
                <View style={[styles.badge, { backgroundColor: c.tags.error.text }]}>
                  <Text style={styles.badgeText}>{tab.badge}</Text>
                </View>
              )}
            </View>
            <Text
              size="xs"
              weight={isActive ? "semibold" : "normal"}
              style={{
                color: isActive ? activeColor : inactiveColor,
                fontSize: 11,
                marginTop: 3,
              }}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function LawyerTabBar({
  activeTab,
  onTabChange,
  unreadCount = 0,
}: TabBarProps) {
  return (
    <CommonTabBar
      tabs={LAWYER_TABS}
      activeTab={activeTab}
      onTabChange={onTabChange}
    />
  );
}

export function ClientTabBar({
  activeTab,
  onTabChange,
  unreadCount = 0,
}: TabBarProps) {
  return (
    <CommonTabBar
      tabs={CLIENT_TABS}
      activeTab={activeTab}
      onTabChange={onTabChange}
    />
  );
}

export function BottomTabBar({
  activeTab,
  onTabChange,
  unreadCount = 0,
  role = "lawyer",
}: TabBarProps) {
  if (role === "client") {
    return (
      <ClientTabBar
        activeTab={activeTab}
        onTabChange={onTabChange}
        unreadCount={unreadCount}
      />
    );
  }

  return (
    <LawyerTabBar
      activeTab={activeTab}
      onTabChange={onTabChange}
      unreadCount={unreadCount}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    height: 60,
    borderTopWidth: 1,
    paddingBottom: 6,
    paddingTop: 0,
    alignItems: "stretch",
    justifyContent: "space-around",
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 7,
    paddingBottom: 3,
    borderTopWidth: 2,
    borderTopColor: "transparent",
    marginTop: -1,
  },
  iconContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -10,
    borderRadius: 9,
    minWidth: 17,
    height: 17,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
    paddingTop: 0,
    alignItems: "flex-start",
    transform: [{ translateY: -1 }],
  },
});
