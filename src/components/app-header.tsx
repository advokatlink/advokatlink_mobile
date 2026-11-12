import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HStack, Heading, useGluestack } from '@/components/ui';
import {
  ArrowLeftIcon,
  EditIcon,
  MoreHorizontalIcon,
  PlusIcon,
  UserIcon,
} from '@/components/ui/icons';

export type HeaderRightAction = 'profile' | 'edit' | 'add' | 'more' | 'none';
export type HeaderLeftAction = 'add' | 'none';

export interface AppHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  leftAction?: HeaderLeftAction;
  onLeftPress?: () => void;
  rightAction?: HeaderRightAction;
  onRightPress?: () => void;
}

export function AppHeader({
  title,
  showBack = false,
  onBack,
  leftAction = 'none',
  onLeftPress,
  rightAction = 'none',
  onRightPress,
}: AppHeaderProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === 'dark';
  const insets = useSafeAreaInsets();

  const bgColor = isDark ? '#1E293B' : '#FFFFFF';
  const borderColor = isDark ? '#334155' : '#E2E8F0';
  const iconColor = isDark ? '#F8FAFC' : '#0F172A';
  const neutralBtnBg = isDark ? '#334155' : '#F1F5F9';

  const renderRightButton = () => {
    if (rightAction === 'none' || !onRightPress) {
      return null;
    }

    if (rightAction === 'add') {
      return (
        <TouchableOpacity
          onPress={onRightPress}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
          style={[styles.circleBtn, { backgroundColor: '#2563EB' }]}>
          <PlusIcon size={20} color="#FFFFFF" />
        </TouchableOpacity>
      );
    }

    if (rightAction === 'edit') {
      return (
        <TouchableOpacity
          onPress={onRightPress}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
          style={[styles.circleBtn, { backgroundColor: neutralBtnBg }]}>
          <EditIcon size={18} color={iconColor} />
        </TouchableOpacity>
      );
    }

    if (rightAction === 'more') {
      return (
        <TouchableOpacity
          onPress={onRightPress}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
          style={[styles.circleBtn, { backgroundColor: neutralBtnBg }]}>
          <MoreHorizontalIcon size={18} color={iconColor} />
        </TouchableOpacity>
      );
    }

    if (rightAction === 'profile') {
      return (
        <TouchableOpacity
          onPress={onRightPress}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
          style={[styles.circleBtn, { backgroundColor: neutralBtnBg }]}>
          <UserIcon size={18} color={iconColor} />
        </TouchableOpacity>
      );
    }

    return null;
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: bgColor,
          borderBottomColor: borderColor,
          paddingTop: Math.max(insets.top, 8) + 4,
        },
      ]}>
      <HStack style={styles.bar}>
        {/* Left item: Back button, leftAction (+), or empty placeholder */}
        <View style={styles.sideItem}>
          {showBack && onBack ? (
            <TouchableOpacity
              onPress={onBack}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.7}
              style={styles.actionBtn}>
              <ArrowLeftIcon size={22} color={iconColor} />
            </TouchableOpacity>
          ) : leftAction === 'add' && onLeftPress ? (
            <TouchableOpacity
              onPress={onLeftPress}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.7}
              style={[styles.circleBtn, { backgroundColor: '#2563EB' }]}>
              <PlusIcon size={20} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Center: Title */}
        <View style={styles.centerItem}>
          <Heading size="md" weight="bold" numberOfLines={1} style={styles.titleText}>
            {title}
          </Heading>
        </View>

        {/* Right item: Contextual button or empty placeholder */}
        <View style={styles.sideItemRight}>{renderRightButton()}</View>
      </HStack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 52,
    justifyContent: 'center',
  },
  bar: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideItem: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  sideItemRight: {
    width: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  centerItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  titleText: {
    textAlign: 'center',
  },
  actionBtn: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
