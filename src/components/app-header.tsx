import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  HStack,
  Heading,
  IconButton,
  PrimaryCircleButton,
  SubtleCircleButton,
  Text,
  useBaseTheme,
} from '@/components/ui';
import {
  ArrowLeftIcon,
  CheckIcon,
  EditIcon,
  MoreHorizontalIcon,
  PlusIcon,
  TrashIcon,
  UserIcon,
} from '@/components/ui/icons';

export type HeaderRightAction = 'profile' | 'edit' | 'add' | 'more' | 'delete' | 'confirm' | 'none';
export type HeaderLeftAction = 'add' | 'none';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  leftAction?: HeaderLeftAction;
  onLeftPress?: () => void;
  rightAction?: HeaderRightAction;
  onRightPress?: () => void;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  leftAction = 'none',
  onLeftPress,
  rightAction = 'none',
  onRightPress,
}: AppHeaderProps) {
  const { isDark, colors } = useBaseTheme();
  const insets = useSafeAreaInsets();
  const primaryCircleIconColor = isDark ? '#191919' : '#FFFFFF';
  const secondaryCircleIconColor = isDark ? '#FFFFFF' : '#191919';

  const renderRightButton = () => {
    if (rightAction === 'none' || !onRightPress) {
      return null;
    }

    if (rightAction === 'add') {
      return (
        <PrimaryCircleButton
          size="md"
          onPress={onRightPress}
          icon={<PlusIcon size={18} color={primaryCircleIconColor} />}
        />
      );
    }

    if (rightAction === 'confirm') {
      return (
        <PrimaryCircleButton
          size="md"
          onPress={onRightPress}
          icon={<CheckIcon size={18} color={primaryCircleIconColor} />}
        />
      );
    }

    if (rightAction === 'edit') {
      return (
        <SubtleCircleButton
          size="md"
          onPress={onRightPress}
          icon={<EditIcon size={16} color={secondaryCircleIconColor} />}
        />
      );
    }

    if (rightAction === 'more') {
      return (
        <SubtleCircleButton
          size="md"
          onPress={onRightPress}
          icon={<MoreHorizontalIcon size={16} color={secondaryCircleIconColor} />}
        />
      );
    }

    if (rightAction === 'profile') {
      return (
        <SubtleCircleButton
          size="md"
          onPress={onRightPress}
          icon={<UserIcon size={16} color={secondaryCircleIconColor} />}
        />
      );
    }

    if (rightAction === 'delete') {
      return (
        <IconButton
          variant="danger"
          size="md"
          onPress={onRightPress}
          icon={<TrashIcon size={16} color={colors.tags.error.text} />}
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
            <PrimaryCircleButton
              size="md"
              onPress={onLeftPress}
              icon={<PlusIcon size={18} color={primaryCircleIconColor} />}
            />
          ) : null}
        </View>

        <View style={styles.centerItem}>
          <Heading size="md" weight="semibold" numberOfLines={1} style={styles.titleText}>
            {title}
          </Heading>
          {subtitle ? (
            <Text size="xs" subtle numberOfLines={1} style={styles.subtitleText}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.sideItemRight}>{renderRightButton()}</View>
      </HStack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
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
  subtitleText: {
    textAlign: 'center',
    lineHeight: 15,
    marginTop: 1,
  },
});
