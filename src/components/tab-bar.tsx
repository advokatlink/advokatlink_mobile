import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGluestack } from "./ui/gluestack-ui-provider";
import {
  BriefcaseIcon,
  CatalogIcon,
  ClockIcon,
  ReceiptIcon,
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

interface TabBarProps {
  activeTab: AppTabKey;
  onTabChange: (tab: AppTabKey) => void;
  unreadCount?: number;
}

export function BottomTabBar({
  activeTab,
  onTabChange,
  unreadCount = 0,
}: TabBarProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const insets = useSafeAreaInsets();

  const tabs: {
    key: AppTabKey;
    label: string;
    iconComponent: React.ComponentType<{ size?: number; color?: string }>;
    badge?: number;
  }[] = [
    { key: "timeline", label: "Головна", iconComponent: ClockIcon },
    // {
    //   key: "messages",
    //   label: "Чат",
    //   iconComponent: ChatIcon,
    //   badge: unreadCount,
    // },
    { key: "cases", label: "Справи", iconComponent: BriefcaseIcon },
    { key: "clients", label: "Клієнти", iconComponent: UserIcon },
    { key: "services", label: "Послуги", iconComponent: CatalogIcon },
    // { key: "invoices", label: "Рахунки", iconComponent: ReceiptIcon },
    { key: "tasks", label: "Завдання", iconComponent: ReceiptIcon },
  ];

  const bgColor = isDark ? "#1E293B" : "#FFFFFF";
  const borderColor = isDark ? "#334155" : "#E2E8F0";
  const activeColor = isDark ? "#60A5FA" : "#1D4ED8";
  const inactiveColor = isDark ? "#94A3B8" : "#64748B";

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: bgColor,
          borderTopColor: borderColor,
          paddingBottom: Math.max(insets.bottom, 6),
          height: 64 + Math.max(insets.bottom, 6),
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
            style={styles.tabButton}
          >
            <View style={styles.iconContainer}>
              <Icon size={24} color={isActive ? activeColor : inactiveColor} />
              {Boolean(tab.badge && tab.badge > 0) && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{tab.badge}</Text>
                </View>
              )}
            </View>
            <Text
              size="xs"
              weight={isActive ? "bold" : "normal"}
              style={{
                color: isActive ? activeColor : inactiveColor,
                fontSize: 11,
                marginTop: 4,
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

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    height: 64,
    borderTopWidth: 1,
    paddingBottom: 6,
    paddingTop: 6,
    alignItems: "center",
    justifyContent: "space-around",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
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
    backgroundColor: "#EF4444",
    borderRadius: 9,
    minWidth: 18,
    height: 18,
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
    transform: [{ translateY: -2 }],
  },
});
