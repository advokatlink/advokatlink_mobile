import React, { useCallback, useRef, useState } from "react";
import {
  Animated,
  GestureResponderEvent,
  Keyboard,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SearchIcon, XIcon } from "../icons";
import { useBaseTheme } from "../use-base-theme";

const SEARCH_CONTAINER_HEIGHT = 56;
const DEFAULT_PULL_THRESHOLD = 44;

export interface PullToSearchScrollViewProps
  extends Omit<ScrollViewProps, "onScroll" | "scrollEventThrottle"> {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  pullThreshold?: number;
  children: React.ReactNode;
}

/**
 * ScrollView with a hidden search bar tucked beneath the top bar.
 * Pulling down from the top of the list smoothly reveals the search input
 * on both iOS (overscroll bounce) and Android (touch pull gesture).
 */
export function PullToSearchScrollView({
  value,
  onChangeText,
  placeholder = "Пошук...",
  pullThreshold = DEFAULT_PULL_THRESHOLD,
  children,
  ...scrollViewProps
}: PullToSearchScrollViewProps) {
  const { colors } = useBaseTheme();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [revealAnim] = useState(() => new Animated.Value(0));
  const scrollOffsetRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const pullDistanceRef = useRef(0);
  const isOpenRef = useRef(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const openSearch = useCallback(() => {
    isOpenRef.current = true;
    setIsSearchOpen(true);
    Animated.spring(revealAnim, {
      toValue: 1,
      useNativeDriver: false,
      damping: 22,
      stiffness: 220,
      mass: 0.9,
    }).start();
  }, [revealAnim]);

  const closeSearch = useCallback(() => {
    isOpenRef.current = false;
    setIsSearchOpen(false);
    Keyboard.dismiss();
    Animated.timing(revealAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [revealAnim]);

  const handleClearAndClose = useCallback(() => {
    onChangeText("");
    closeSearch();
  }, [onChangeText, closeSearch]);

  const handleTouchStart = useCallback((e: GestureResponderEvent) => {
    if (!isOpenRef.current && scrollOffsetRef.current <= 2) {
      touchStartYRef.current = e.nativeEvent.pageY;
      pullDistanceRef.current = 0;
    } else {
      touchStartYRef.current = null;
    }
  }, []);

  const handleTouchMove = useCallback(
    (e: GestureResponderEvent) => {
      if (
        isOpenRef.current ||
        touchStartYRef.current === null ||
        scrollOffsetRef.current > 2
      ) {
        return;
      }
      const dy = e.nativeEvent.pageY - touchStartYRef.current;
      if (dy > 6) {
        pullDistanceRef.current = dy;
        const progress = Math.min(1, dy / pullThreshold);
        revealAnim.setValue(progress);
      }
    },
    [pullThreshold, revealAnim]
  );

  const handleTouchEnd = useCallback(() => {
    if (!isOpenRef.current && touchStartYRef.current !== null) {
      if (pullDistanceRef.current >= pullThreshold) {
        openSearch();
      } else if (pullDistanceRef.current > 0) {
        Animated.timing(revealAnim, {
          toValue: 0,
          duration: 160,
          useNativeDriver: false,
        }).start();
      }
    }
    touchStartYRef.current = null;
    pullDistanceRef.current = 0;
  }, [openSearch, pullThreshold, revealAnim]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      scrollOffsetRef.current = y;

      if (!isOpenRef.current && y < 0) {
        const pulled = Math.abs(y);
        pullDistanceRef.current = Math.max(pullDistanceRef.current, pulled);
        revealAnim.setValue(Math.min(1, pulled / pullThreshold));
      } else if (isOpenRef.current && !value.trim() && y > 40) {
        closeSearch();
      }
    },
    [closeSearch, pullThreshold, revealAnim, value]
  );

  const handleScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (
        !isOpenRef.current &&
        e.nativeEvent.contentOffset.y <= -pullThreshold
      ) {
        openSearch();
      }
    },
    [openSearch, pullThreshold]
  );

  const animatedHeight = revealAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, SEARCH_CONTAINER_HEIGHT],
    extrapolate: "clamp",
  });

  const animatedTranslateY = revealAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 0],
    extrapolate: "clamp",
  });

  return (
    <View style={styles.root}>
      <Animated.View
        pointerEvents={isSearchOpen ? "auto" : "none"}
        style={[
          styles.searchContainer,
          {
            height: animatedHeight,
            opacity: revealAnim,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.inputBg,
              transform: [{ translateY: animatedTranslateY }],
            },
          ]}
        >
          <SearchIcon size={16} color={colors.textSecondary} />
          <TextInput
            ref={inputRef}
            placeholder={placeholder}
            placeholderTextColor={colors.textTertiary}
            value={value}
            onChangeText={onChangeText}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.text }]}
          />
          <TouchableOpacity
            onPress={handleClearAndClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
          >
            <XIcon size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={true}
        alwaysBounceVertical={true}
        overScrollMode="never"
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onScrollEndDrag={handleScrollEndDrag}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        {...scrollViewProps}
      >
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  searchContainer: {
    overflow: "hidden",
    paddingHorizontal: 16,
    justifyContent: "flex-end",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    marginBottom: 4,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderCurve: "continuous",
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  closeBtn: {
    padding: 2,
  },
});
