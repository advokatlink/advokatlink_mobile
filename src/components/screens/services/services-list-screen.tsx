import {
  Card,
  EmptyState,
  Heading,
  HStack,
  SearchInputBar,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
} from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { DEFAULT_SERVICE_CATEGORIES, ServiceItem } from "@/data/mock-data";
import React, { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

export const SERVICE_CATEGORIES: ServiceItem["category"][] =
  DEFAULT_SERVICE_CATEGORIES;

interface ServicesListScreenProps {
  services: ServiceItem[];
  onSelectService: (serviceId: string) => void;
}

export function ServicesListScreen({
  services,
  onSelectService,
}: ServicesListScreenProps) {
  const { colors } = useBaseTheme();

  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState("");

  const toggleCategory = (cat: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const allCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    const addUnique = (cat: string) => {
      const trimmed = cat.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push(trimmed);
    };
    DEFAULT_SERVICE_CATEGORIES.forEach(addUnique);
    services.forEach((s) => addUnique(s.category));
    return list;
  }, [services]);

  const groupedServices = allCategories.map((category) => {
    let catServices = services.filter((s) => s.category === category);
    if (normalizedQuery) {
      catServices = catServices.filter(
        (s) =>
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.description.toLowerCase().includes(normalizedQuery) ||
          s.category.toLowerCase().includes(normalizedQuery) ||
          (s.subcategory &&
            s.subcategory.toLowerCase().includes(normalizedQuery)) ||
          (s.priceNote &&
            s.priceNote.toLowerCase().includes(normalizedQuery))
      );
    }
    if (catServices.length === 0) return null;

    return {
      category,
      items: catServices,
    };
  }).filter(
    (
      group
    ): group is {
      category: ServiceItem["category"];
      items: ServiceItem[];
    } => group !== null
  );

  const chevronColor = colors.textTertiary;
  const iosGroupBg = colors.card;
  const iosSeparatorColor = colors.border;

  const isEmpty = services.length === 0;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        isEmpty && styles.emptyContainer,
      ]}
    >
      {!isEmpty && (
        <SearchInputBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Пошук послуги, категорії чи опису..."
          style={styles.searchBar}
        />
      )}

      {isEmpty ? (
        <EmptyState
          image={EMPTY_STATE_IMAGES.services}
          title="Каталог послуг порожній"
          description="Додайте юридичні послуги з описом та вартістю, щоб зручно формувати рахунки."
        />
      ) : groupedServices.length === 0 ? (
        <Card variant="elevated">
          <Text size="sm" subtle style={styles.emptyText}>
            Послуг за запитом «{searchQuery}» не знайдено.
          </Text>
        </Card>
      ) : (
        <VStack space="md">
          {groupedServices.map((group) => {
            const isCatCollapsed = normalizedQuery
              ? false
              : !!collapsedCategories[group.category];

            return (
              <View key={group.category} style={styles.categoryBlock}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => toggleCategory(group.category)}
                  style={styles.categoryHeader}
                >
                  <HStack style={styles.justifyBetween}>
                    <HStack space="xs" style={styles.alignCenterY}>
                      <Heading size="sm" weight="bold">
                        {group.category}
                      </Heading>
                      <Text size="xs" subtle>
                        {group.items.length}
                      </Text>
                    </HStack>
                    {isCatCollapsed ? (
                      <ChevronDownIcon size={18} color={chevronColor} />
                    ) : (
                      <ChevronUpIcon size={18} color={chevronColor} />
                    )}
                  </HStack>
                </TouchableOpacity>

                {!isCatCollapsed && (
                  <View style={styles.categoryBody}>
                    <View
                      style={[
                        styles.iosGroupedList,
                        { backgroundColor: iosGroupBg },
                      ]}
                    >
                      {group.items.map((srv, idx) => (
                        <View key={srv.id}>
                          {idx > 0 && (
                            <View
                              style={[
                                styles.iosSeparator,
                                { backgroundColor: iosSeparatorColor },
                              ]}
                            />
                          )}
                          <TouchableOpacity
                            activeOpacity={0.6}
                            onPress={() => onSelectService(srv.id)}
                            style={styles.iosRow}
                          >
                            <HStack
                              space="sm"
                              style={styles.justifyBetween}
                            >
                              <Text
                                size="sm"
                                weight="medium"
                                numberOfLines={2}
                                style={styles.flex1}
                              >
                                {srv.title}
                              </Text>
                              <VStack style={styles.priceCol}>
                                <Text
                                  size="sm"
                                  weight="semibold"
                                  style={styles.priceText}
                                >
                                  {srv.price > 0
                                    ? `${srv.price.toLocaleString()} грн`
                                    : "—"}
                                </Text>
                                {Boolean(srv.priceNote?.trim()) && (
                                  <Text
                                    size="2xs"
                                    subtle
                                    numberOfLines={1}
                                    style={styles.priceNoteText}
                                  >
                                    {srv.priceNote}
                                  </Text>
                                )}
                              </VStack>
                            </HStack>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </VStack>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  searchBar: {
    marginBottom: 14,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: 12,
  },
  categoryBlock: {
    width: "100%",
  },
  categoryHeader: {
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  categoryBody: {
    paddingTop: 4,
  },
  iosGroupedList: {
    borderRadius: 16,
    borderCurve: "continuous",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  iosRow: {
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  iosSeparator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
  alignCenterY: {
    alignItems: "center",
  },
  priceCol: {
    alignItems: "flex-end",
    flexShrink: 0,
    maxWidth: "45%",
    gap: 0,
  },
  priceText: {
    color: "#2383E2",
    lineHeight: 18,
  },
  priceNoteText: {
    textAlign: "right",
    lineHeight: 13,
    marginTop: -2,
  },
  flex1: {
    flex: 1,
  },
});
