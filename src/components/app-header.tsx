import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HStack, Heading, useGluestack } from '@/components/ui';
import { ArrowLeftIcon, UserIcon } from '@/components/ui/icons';

export interface AppHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  showProfile?: boolean;
  onProfilePress?: () => void;
}

export function AppHeader({
  title,
  showBack = false,
  onBack,
  showProfile = true,
  onProfilePress,
}: AppHeaderProps) {
  const { colorMode } = useGluestack();
  const isDark = colorMode === 'dark';
  const insets = useSafeAreaInsets();

  const bgColor = isDark ? '#1E293B' : '#FFFFFF';
  const borderColor = isDark ? '#334155' : '#E2E8F0';
  const iconColor = isDark ? '#F8FAFC' : '#0F172A';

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
        {/* Left item: Back button or empty placeholder */}
        <View style={styles.sideItem}>
          {showBack && onBack ? (
            <TouchableOpacity
              onPress={onBack}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.7}
              style={styles.actionBtn}>
              <ArrowLeftIcon size={22} color={iconColor} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Center: Title */}
        <View style={styles.centerItem}>
          <Heading size="md" weight="bold" numberOfLines={1} style={styles.titleText}>
            {title}
          </Heading>
        </View>

        {/* Right item: User icon or empty placeholder */}
        <View style={styles.sideItemRight}>
          {showProfile && onProfilePress ? (
            <TouchableOpacity
              onPress={onProfilePress}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.7}
              style={[
                styles.profileBtn,
                { backgroundColor: isDark ? '#334155' : '#F1F5F9' },
              ]}>
              <UserIcon size={18} color={iconColor} />
            </TouchableOpacity>
          ) : null}
        </View>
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
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
