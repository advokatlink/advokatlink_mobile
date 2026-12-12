import { getBaseColors } from "@/constants/theme";
import { BriefcaseBusiness, UsersRound } from "lucide-react-native";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useGluestack } from "./ui/gluestack-ui-provider";
import { CheckSquareIcon, HomeIcon, ScrollIcon } from "./ui/icons";
import { Text } from "./ui/text";

export type AppTabKey =
  | "timeline"
  | "messages"
  | "clients"
  | "cases"
  | "tasks"
  | "services";

interface TabItemConfig {
  key: AppTabKey;
  label: string;
  iconComponent: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  badge?: number;
}

interface TabBarProps {
  activeTab: AppTabKey;
  onTabChange: (tab: AppTabKey) => void;
  unreadCount?: number;
  role?: "lawyer" | "client" | null;
}

export const APP_TABS: TabItemConfig[] = [
  { key: "timeline", label: "Головна", iconComponent: HomeIcon },
  { key: "cases", label: "Справи", iconComponent: ScrollIcon },
  { key: "clients", label: "Клієнти", iconComponent: UsersRound },
  { key: "services", label: "Послуги", iconComponent: BriefcaseBusiness },
  { key: "tasks", label: "Завдання", iconComponent: CheckSquareIcon },
];

export function BottomTabBar({
  activeTab,
  onTabChange,
  role = "lawyer",
}: TabBarProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";
  const c = getBaseColors(isDark);
  const insets = useSafeAreaInsets();

  const visibleTabs =
    role === "client"
      ? APP_TABS.filter((tab) => tab.key !== "clients")
      : APP_TABS;

  const activeAccentColor = isDark ? "#4DA3FF" : c.accent;
  const inactiveColor = isDark ? c.textTertiary : c.text;
  const bottomInset = Math.max(insets.bottom, 6);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? c.bgSecondary : c.card,
          borderTopColor: c.border,
          paddingBottom: bottomInset,
          height: 60 + bottomInset,
        },
      ]}
    >
      {visibleTabs.map((tab) => {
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
                <Animated.View
                  entering={FadeIn.duration(200)}
                  pointerEvents="none"
                  style={styles.activeGlowContainer}
                >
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
                </Animated.View>
                <Animated.View
                  entering={FadeIn.duration(180)}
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
                size={20}
                color={isActive ? activeAccentColor : inactiveColor}
                strokeWidth={2}
              />
              {Boolean(tab.badge && tab.badge > 0) && (
                <View
                  style={[styles.badge, { backgroundColor: c.tags.error.text }]}
                >
                  <Text style={styles.badgeText}>{tab.badge}</Text>
                </View>
              )}
            </View>
            <Text
              size="xs"
              weight={isActive ? "bold" : "semibold"}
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
