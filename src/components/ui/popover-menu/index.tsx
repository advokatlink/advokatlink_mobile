import React, { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../text";
import { useBaseTheme } from "../use-base-theme";

export interface PopoverMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  iconComponent?: React.ComponentType<{ size?: number; color?: string }>;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export interface PopoverMenuSection {
  title?: string;
  items: PopoverMenuItem[];
}

export interface PopoverMenuProps {
  visible: boolean;
  onClose: () => void;
  /** Flat list of items (used when `sections` is not provided) */
  items?: PopoverMenuItem[];
  /** Grouped sections with optional section titles */
  sections?: PopoverMenuSection[];
  /** Optional header title when using flat `items` */
  title?: string;
  /** Distance from top of screen (defaults to directly below AppHeader) */
  top?: number;
  /** Distance from right edge of screen */
  right?: number;
  /** Menu width */
  width?: number;
}

export function PopoverMenu({
  visible,
  onClose,
  items,
  sections,
  title,
  top,
  right = 16,
  width = 250,
}: PopoverMenuProps) {
  const { isDark, colors } = useBaseTheme();
  const insets = useSafeAreaInsets();

  const [opacityAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(0.92));
  const [translateYAnim] = useState(() => new Animated.Value(-8));

  useEffect(() => {
    if (visible) {
      opacityAnim.setValue(0);
      scaleAnim.setValue(0.92);
      translateYAnim.setValue(-8);

      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 9,
          tension: 120,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 9,
          tension: 120,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, opacityAnim, scaleAnim, translateYAnim]);

  const resolvedSections: PopoverMenuSection[] = sections
    ? sections
    : items
      ? [{ title, items }]
      : [];

  const anchorTop = top ?? Math.max(insets.top, 8) + 56;
  const surfaceBg = isDark ? "#1E2025" : colors.card;
  const borderColor = isDark ? "rgba(255,255,255,0.09)" : colors.border;
  const itemDividerColor = isDark ? "rgba(255,255,255,0.07)" : colors.border;
  const sectionGapColor = isDark ? "rgba(0,0,0,0.45)" : colors.bgSecondary;
  const pressedBg = isDark ? "rgba(255,255,255,0.07)" : colors.bgHover;

  const handleItemPress = (item: PopoverMenuItem) => {
    if (item.disabled) return;
    onClose();
    // Small delay prevents iOS from swallowing a Modal/Alert opened on the same tick as Modal close
    setTimeout(() => {
      item.onPress();
    }, 60);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <Animated.View
          style={[
            styles.menuCard,
            {
              top: anchorTop,
              right,
              width,
              backgroundColor: surfaceBg,
              borderColor,
              opacity: opacityAnim,
              transform: [
                { translateY: translateYAnim },
                { scale: scaleAnim },
              ],
            },
          ]}
        >
          {resolvedSections.map((section, sectionIdx) => (
            <React.Fragment key={`section-${sectionIdx}`}>
              {sectionIdx > 0 && (
                <View
                  style={[
                    styles.sectionSeparator,
                    { backgroundColor: sectionGapColor },
                  ]}
                />
              )}

              {section.title ? (
                <View
                  style={[
                    styles.sectionHeader,
                    { borderBottomColor: itemDividerColor },
                  ]}
                >
                  <Text size="xs" weight="medium" subtle numberOfLines={1}>
                    {section.title}
                  </Text>
                </View>
              ) : null}

              {section.items.map((item, itemIdx) => {
                const IconComponent = item.iconComponent;
                const itemColor = item.destructive
                  ? colors.tags.error.text
                  : colors.text;
                const showDivider = itemIdx < section.items.length - 1;

                return (
                  <Pressable
                    key={item.id}
                    disabled={item.disabled}
                    onPress={() => handleItemPress(item)}
                    style={({ pressed }) => [
                      styles.itemRow,
                      showDivider && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: itemDividerColor,
                      },
                      pressed && !item.disabled && { backgroundColor: pressedBg },
                      item.disabled && styles.itemDisabled,
                    ]}
                  >
                    <Text
                      size="sm"
                      weight="medium"
                      numberOfLines={2}
                      style={[styles.itemLabel, { color: itemColor }]}
                    >
                      {item.label}
                    </Text>

                    <View style={styles.itemIcon}>
                      {item.icon ? (
                        item.icon
                      ) : IconComponent ? (
                        <IconComponent size={18} color={itemColor} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </React.Fragment>
          ))}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.18)",
  },
  menuCard: {
    position: "absolute",
    borderRadius: 14,
    borderCurve: "continuous",
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 14,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionSeparator: {
    height: 6,
    width: "100%",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  itemLabel: {
    flex: 1,
  },
  itemIcon: {
    width: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  itemDisabled: {
    opacity: 0.45,
  },
});
