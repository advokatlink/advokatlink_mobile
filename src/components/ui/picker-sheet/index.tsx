import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { PrimaryCircleButton } from '../button';
import { Heading } from '../heading';
import { CheckIcon } from '../icons';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface PickerSheetOption {
  id: string;
  title: string;
  overline?: string;
  subtitle?: string;
}

export interface PickerSheetProps<T> {
  visible: boolean;
  items: T[];
  keyExtractor: (item: T) => string;
  selectedIds: string[];
  multiple?: boolean;
  confirmable?: boolean;
  onClose: () => void;
  onConfirm: (selectedIds: string[]) => boolean | void;
  title?: string;
  emptyText?: string;
  renderItem: (item: T, isSelected: boolean) => React.ReactNode;
  renderFooter?: (selectedIds: string[]) => React.ReactNode;
}

const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 650;

export function PickerSheet<T>({
  visible,
  items,
  keyExtractor,
  selectedIds,
  multiple = false,
  confirmable = false,
  onClose,
  onConfirm,
  title = 'Оберіть значення',
  emptyText = 'Список порожній.',
  renderItem,
  renderFooter,
}: PickerSheetProps<T>) {
  const { isDark, colors } = useBaseTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [draftIds, setDraftIds] = useState<string[]>(selectedIds);
  const [prevVisible, setPrevVisible] = useState(visible);
  const [modalVisible, setModalVisible] = useState(visible);
  const isVisibleRef = useRef(visible);

  const translateY = useSharedValue(windowHeight);
  const backdropOpacity = useSharedValue(0);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setDraftIds(selectedIds);
      setModalVisible(true);
    }
  }

  useEffect(() => {
    isVisibleRef.current = visible;
  }, [visible]);

  const handleCloseComplete = useCallback(() => {
    if (!isVisibleRef.current) {
      setModalVisible(false);
    }
  }, []);

  const handleGestureDismiss = useCallback(() => {
    setModalVisible(false);
    onClose();
  }, [onClose]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(4)
        .onUpdate((event) => {
          const nextY = Math.max(0, event.translationY);
          translateY.set(nextY);
          backdropOpacity.set(
            interpolate(nextY, [0, 350], [1, 0.2], Extrapolation.CLAMP)
          );
        })
        .onEnd((event) => {
          if (
            event.translationY > DISMISS_DISTANCE ||
            event.velocityY > DISMISS_VELOCITY
          ) {
            backdropOpacity.set(withTiming(0, { duration: 180 }));
            translateY.set(
              withTiming(windowHeight, { duration: 180 }, (finished) => {
                if (finished) {
                  scheduleOnRN(handleGestureDismiss);
                }
              })
            );
          } else {
            backdropOpacity.set(withTiming(1, { duration: 180 }));
            translateY.set(
              withSpring(0, {
                damping: 22,
                stiffness: 260,
              })
            );
          }
        })
        .onFinalize((_, success) => {
          if (!success && translateY.get() < DISMISS_DISTANCE) {
            backdropOpacity.set(withTiming(1, { duration: 180 }));
            translateY.set(
              withSpring(0, {
                damping: 22,
                stiffness: 260,
              })
            );
          }
        }),
    [translateY, backdropOpacity, windowHeight, handleGestureDismiss]
  );

  useEffect(() => {
    if (visible) {
      translateY.set(windowHeight);
      backdropOpacity.set(0);
      backdropOpacity.set(
        withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) })
      );
      translateY.set(
        withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) })
      );
    } else if (modalVisible) {
      backdropOpacity.set(
        withTiming(0, { duration: 200, easing: Easing.in(Easing.quad) })
      );
      translateY.set(
        withTiming(
          windowHeight,
          { duration: 220, easing: Easing.in(Easing.cubic) },
          (finished) => {
            if (finished) {
              scheduleOnRN(handleCloseComplete);
            }
          }
        )
      );
    }
  }, [
    visible,
    modalVisible,
    windowHeight,
    translateY,
    backdropOpacity,
    handleCloseComplete,
  ]);

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const requiresConfirm = multiple || confirmable;

  const handleItemPress = (id: string) => {
    if (!requiresConfirm) {
      const result = onConfirm([id]);
      if (result !== false) {
        onClose();
      }
      return;
    }

    if (!multiple) {
      setDraftIds([id]);
      return;
    }

    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const result = onConfirm(draftIds);
    if (result !== false) {
      onClose();
    }
  };

  const confirmIconColor = isDark ? '#191919' : '#FFFFFF';
  const activeIds = requiresConfirm ? draftIds : selectedIds;

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView
        style={styles.root}
        pointerEvents={visible ? 'auto' : 'none'}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.overlay}>
          <Animated.View style={[styles.backdropLayer, backdropAnimatedStyle]}>
            <Pressable style={styles.backdrop} onPress={onClose} />
          </Animated.View>

          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                paddingBottom: Math.max(insets.bottom, 16),
              },
              sheetAnimatedStyle,
            ]}>
            <GestureDetector gesture={panGesture}>
              <View collapsable={false}>
                <View style={styles.handleWrapper}>
                  <View
                    style={[
                      styles.handle,
                      { backgroundColor: colors.borderStrong },
                    ]}
                  />
                </View>

                <View
                  style={[
                    styles.header,
                    { borderBottomColor: colors.border },
                  ]}>
                  <View style={styles.headerSideSpacer} />
                  <Heading
                    size="md"
                    weight="semibold"
                    numberOfLines={1}
                    style={styles.headerTitle}>
                    {title}
                  </Heading>
                  <View style={styles.headerSideRight}>
                    {requiresConfirm && (
                      <PrimaryCircleButton
                        size="md"
                        onPress={handleConfirm}
                        icon={<CheckIcon size={18} color={confirmIconColor} />}
                      />
                    )}
                  </View>
                </View>
              </View>
            </GestureDetector>

            {items.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text size="sm" subtle style={styles.emptyText}>
                  {emptyText}
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={styles.list}
                contentContainerStyle={styles.listContent}
                keyboardShouldPersistTaps="handled">
                {items.map((item, idx) => {
                  const id = keyExtractor(item);
                  const isSelected = activeIds.includes(id);
                  return (
                    <Pressable
                      key={id}
                      onPress={() => handleItemPress(id)}
                      style={({ pressed }) => [
                        styles.row,
                        idx > 0 && {
                          borderTopWidth: StyleSheet.hairlineWidth,
                          borderTopColor: colors.border,
                        },
                        {
                          backgroundColor: pressed
                            ? colors.bgHover
                            : 'transparent',
                        },
                      ]}>
                      <View style={styles.rowContent}>
                        {renderItem(item, isSelected)}
                      </View>

                      <View style={styles.checkSlot}>
                        {isSelected && (
                          <CheckIcon size={20} color={colors.text} />
                        )}
                      </View>
                    </Pressable>
                  );
                })}

                {renderFooter ? renderFooter(activeIds) : null}
              </ScrollView>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    height: '80%',
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 56,
  },
  headerSideSpacer: {
    width: 36,
  },
  headerSideRight: {
    width: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  rowContent: {
    flex: 1,
  },
  checkSlot: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyText: {
    textAlign: 'center',
  },
});
