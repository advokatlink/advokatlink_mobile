import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HStack, Heading, IconButton, useBaseTheme } from '@/components/ui';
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
  const { colors } = useBaseTheme();
  const insets = useSafeAreaInsets();

  const renderRightButton = () => {
    if (rightAction === 'none' || !onRightPress) {
      return null;
    }

    if (rightAction === 'add') {
      return (
        <IconButton
          variant="solid"
          onPress={onRightPress}
          icon={<PlusIcon size={18} color={colors.textInverse} />}
        />
      );
    }

    if (rightAction === 'edit') {
      return (
        <IconButton
          variant="subtle"
          onPress={onRightPress}
          icon={<EditIcon size={16} color={colors.text} />}
        />
      );
    }

    if (rightAction === 'more') {
      return (
        <IconButton
          variant="subtle"
          onPress={onRightPress}
          icon={<MoreHorizontalIcon size={16} color={colors.text} />}
        />
      );
    }

    if (rightAction === 'profile') {
      return (
        <IconButton
          variant="subtle"
          onPress={onRightPress}
          icon={<UserIcon size={16} color={colors.text} />}
        />
      );
    }

    return null;
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bg,
          borderBottomColor: colors.border,
          paddingTop: Math.max(insets.top, 8) + 4,
        },
      ]}>
      <HStack style={styles.bar}>
        <View style={styles.sideItem}>
          {showBack && onBack ? (
            <IconButton
              variant="ghost"
              onPress={onBack}
              icon={<ArrowLeftIcon size={20} color={colors.text} />}
            />
          ) : leftAction === 'add' && onLeftPress ? (
            <IconButton
              variant="solid"
              onPress={onLeftPress}
              icon={<PlusIcon size={18} color={colors.textInverse} />}
            />
          ) : null}
        </View>

        <View style={styles.centerItem}>
          <Heading size="md" weight="semibold" numberOfLines={1} style={styles.titleText}>
            {title}
          </Heading>
        </View>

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
    paddingVertical: 9,
    minHeight: 50,
    justifyContent: 'center',
  },
  bar: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideItem: {
    width: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  sideItemRight: {
    width: 40,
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
});
