import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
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
  const isDark = colorMode === "dark";
  const c = getBaseColors(isDark);
  const insets = useSafeAreaInsets();

  const activeAccentColor = isDark ? "#4DA3FF" : c.accent;
  const inactiveColor = c.textTertiary;
  const bottomInset = Math.max(insets.bottom, 6);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? c.bgSecondary : c.bg,
          borderTopColor: c.border,
          paddingBottom: bottomInset,
          height: 60 + bottomInset,
        },
      ]}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const Icon = tab.iconComponent;
        const gradientId = `tab-glow-${tab.key}`;

        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onTabChange(tab.key)}
            activeOpacity={0.7}
            style={styles.tabButton}
          >
            {isActive && (
              <>
                <View pointerEvents="none" style={styles.activeGlowContainer}>
                  <Svg
                    width="100%"
                    height="100%"
                    preserveAspectRatio="none"
                    viewBox="0 0 100 100"
                  >
                    <Defs>
                      <RadialGradient
                        id={gradientId}
                        cx="50%"
                        cy="0%"
                        rx="46%"
                        ry="75%"
                        fx="50%"
                        fy="0%"
                      >
                        <Stop
                          offset="0%"
                          stopColor={activeAccentColor}
                          stopOpacity={isDark ? 0.22 : 0.11}
                        />
                        <Stop
                          offset="50%"
                          stopColor={activeAccentColor}
                          stopOpacity={isDark ? 0.07 : 0.03}
                        />
                        <Stop
                          offset="100%"
                          stopColor={activeAccentColor}
                          stopOpacity={0}
                        />
                      </RadialGradient>
                    </Defs>
                    <Rect
                      x="0"
                      y="0"
                      width="100"
                      height="100"
                      fill={`url(#${gradientId})`}
                    />
                  </Svg>
                </View>
                <View
                  pointerEvents="none"
                  style={[
                    styles.activeIndicator,
                    { backgroundColor: activeAccentColor },
                  ]}
                />
              </>
            )}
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
                color: isActive ? activeAccentColor : inactiveColor,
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
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 8,
    paddingBottom: 3,
    overflow: "hidden",
  },
  activeGlowContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  activeIndicator: {
    position: "absolute",
    top: 0,
    width: 38,
    height: 2.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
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
