import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Chip } from '../chip';
import { HStack } from '../hstack';
import { IconButton } from '../icon-button';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  SearchIcon,
  XIcon,
} from '../icons';
import { Text } from '../text';
import { useBaseTheme } from '../use-base-theme';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface FilterSearchBarProps<T extends string> {
  summaryLabel: string;
  options: FilterOption<T>[];
  selectedFilter: T;
  onSelectFilter: (value: T) => void;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  searchPlaceholder?: string;
}

export function FilterSearchBar<T extends string>({
  summaryLabel,
  options,
  selectedFilter,
  onSelectFilter,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Пошук...',
}: FilterSearchBarProps<T>) {
  const { colors } = useBaseTheme();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  return (
    <View style={styles.wrapper}>
      <HStack space="xs" style={styles.topRow}>
        {isSearchOpen ? (
          <HStack
            space="xs"
            style={[
              styles.searchBox,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.accent,
              },
            ]}>
            <SearchIcon size={15} color={colors.textSecondary} />
            <TextInput
              autoFocus
              placeholder={searchPlaceholder}
              placeholderTextColor={colors.textTertiary}
              value={searchQuery}
              onChangeText={onSearchChange}
              style={[styles.searchInput, { color: colors.text }]}
            />
          </HStack>
        ) : (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsFilterOpen((prev) => !prev)}
            style={styles.filterTrigger}>
            <HStack space="xs" style={styles.alignCenter}>
              <Text size="sm" weight="semibold">
                {summaryLabel}
              </Text>
              {isFilterOpen ? (
                <ChevronUpIcon size={16} color={colors.textSecondary} />
              ) : (
                <ChevronDownIcon size={16} color={colors.textSecondary} />
              )}
            </HStack>
          </TouchableOpacity>
        )}

        <IconButton
          variant={isSearchOpen ? 'subtle' : 'subtle'}
          size="md"
          onPress={() => {
            if (isSearchOpen) {
              onSearchChange('');
              setIsSearchOpen(false);
            } else {
              setIsFilterOpen(false);
              setIsSearchOpen(true);
            }
          }}
          icon={
            isSearchOpen ? (
              <XIcon size={16} color={colors.text} />
            ) : (
              <SearchIcon size={16} color={colors.textSecondary} />
            )
          }
        />
      </HStack>

      {isFilterOpen && !isSearchOpen && (
        <View
          style={[
            styles.filterPanel,
            {
              backgroundColor: colors.bgSecondary,
              borderColor: colors.border,
            },
          ]}>
          {options.map((opt) => (
            <Chip
              key={opt.value}
              label={opt.label}
              count={opt.count}
              selected={selectedFilter === opt.value}
              onPress={() => {
                onSelectFilter(opt.value);
                setIsFilterOpen(false);
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    marginBottom: 12,
    gap: 8,
  },
  topRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    minHeight: 36,
  },
  filterTrigger: {
    flex: 1,
    paddingVertical: 4,
  },
  alignCenter: {
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    height: 36,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  filterPanel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
});
