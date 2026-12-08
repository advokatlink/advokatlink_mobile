import React, { useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import { SearchIcon, XIcon } from "../icons";
import { useBaseTheme } from "../use-base-theme";

export interface SearchInputBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Persistent search bar with subtle idle state (opacity 0.5) that smoothly
 * animates to full opacity (1) and focuses when tapped.
 */
export function SearchInputBar({
  value,
  onChangeText,
  placeholder = "Пошук...",
  style,
}: SearchInputBarProps) {
  const { colors } = useBaseTheme();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [opacityAnim] = useState(
    () => new Animated.Value(value.trim() ? 1 : 0.5)
  );

  const animateOpacity = (toValue: number) => {
    Animated.timing(opacityAnim, {
      toValue,
      duration: 150,
      useNativeDriver: true,
    }).start();
  };

  const handleFocus = () => {
    setIsFocused(true);
    animateOpacity(1);
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (!value.trim()) {
      animateOpacity(0.5);
    }
  };

  const handlePressContainer = () => {
    animateOpacity(1);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    onChangeText("");
    if (!isFocused) {
      animateOpacity(0.5);
    }
  };

  return (
    <Animated.View style={[{ opacity: opacityAnim }, style]}>
      <Pressable
        onPress={handlePressContainer}
        style={[styles.container, { backgroundColor: colors.inputBg }]}
      >
        <SearchIcon size={16} color={colors.textSecondary} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          returnKeyType="search"
          style={[styles.input, { color: colors.text }]}
        />
        {value.length > 0 && (
          <TouchableOpacity
            onPress={handleClear}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.clearBtn}
          >
            <XIcon size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderCurve: "continuous",
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 2,
  },
  clearBtn: {
    padding: 2,
  },
});
