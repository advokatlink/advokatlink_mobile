import {
  Card,
  Heading,
  HStack,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  SearchIcon,
  XIcon,
} from "@/components/ui/icons";
import { ServiceItem } from "@/data/mock-data";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export const SERVICE_CATEGORIES: ServiceItem["category"][] = [
  "Судовий процес",
  "Консультації",
  "Документи",
  "Слідчі дії",
];

interface ServicesListScreenProps {
  services: ServiceItem[];
  onSelectService: (serviceId: string) => void;
}

export function ServicesListScreen({
  services,
  onSelectService,
}: ServicesListScreenProps) {
  const { isDark, colors } = useBaseTheme();

  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});
  const [collapsedSubcategories, setCollapsedSubcategories] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState("");

  const toggleCategory = (cat: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const toggleSubcategory = (cat: string, subcat: string) => {
    const key = `${cat}::${subcat}`;
    setCollapsedSubcategories((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const groupedServices = SERVICE_CATEGORIES.map((category) => {
    let catServices = services.filter((s) => s.category === category);
    if (normalizedQuery) {
      catServices = catServices.filter(
        (s) =>
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.description.toLowerCase().includes(normalizedQuery) ||
          (s.subcategory &&
            s.subcategory.toLowerCase().includes(normalizedQuery))
      );
    }
    if (catServices.length === 0) return null;

    const subcatMap = new Map<string, ServiceItem[]>();
    catServices.forEach((srv) => {
      const subcat = srv.subcategory?.trim() || "Загальні";
      const list = subcatMap.get(subcat) ?? [];
      list.push(srv);
      subcatMap.set(subcat, list);
    });

    return {
      category,
      totalCount: catServices.length,
      subcategories: Array.from(subcatMap.entries()).map(([name, items]) => ({
        name,
        items,
      })),
    };
  }).filter(
    (
      group
    ): group is {
      category: ServiceItem["category"];
      totalCount: number;
      subcategories: { name: string; items: ServiceItem[] }[];
    } => group !== null
  );

  const chevronColor = colors.textTertiary;
  const iosGroupBg = colors.card;
  const iosSeparatorColor = colors.border;
  const searchBarBg = colors.inputBg;
  const inputColor = colors.text;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <HStack
        space="xs"
        style={[styles.searchBarContainer, { backgroundColor: searchBarBg }]}
      >
        <SearchIcon size={16} color={isDark ? "#9B9B9B" : "#787774"} />
        <TextInput
          placeholder="Пошук послуги..."
          placeholderTextColor={isDark ? "#6B6B6B" : "#9B9A97"}
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={[styles.searchInput, { color: inputColor }]}
        />
        {searchQuery ? (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setSearchQuery("")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <XIcon size={16} color={isDark ? "#9B9B9B" : "#787774"} />
          </TouchableOpacity>
        ) : null}
      </HStack>

      {groupedServices.length === 0 ? (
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
                        {group.totalCount}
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
                  <VStack space="sm" style={styles.categoryBody}>
                    {group.subcategories.map((sub) => {
                      const subKey = `${group.category}::${sub.name}`;
                      const isSubCollapsed = normalizedQuery
                        ? false
                        : !!collapsedSubcategories[subKey];

                      return (
                        <View key={subKey} style={styles.subcategoryBlock}>
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() =>
                              toggleSubcategory(group.category, sub.name)
                            }
                            style={styles.subcategoryHeader}
                          >
                            <HStack style={styles.justifyBetween}>
                              <HStack space="xs" style={styles.alignCenterY}>
                                <Text
                                  size="xs"
                                  weight="semibold"
                                  style={{
                                    color: isDark ? "#9B9A97" : "#787774",
                                    textTransform: "uppercase",
                                    letterSpacing: 0.4,
                                  }}
                                >
                                  {sub.name}
                                </Text>
                                <Text size="2xs" subtle>
                                  ({sub.items.length})
                                </Text>
                              </HStack>
                              {isSubCollapsed ? (
                                <ChevronDownIcon
                                  size={15}
                                  color={chevronColor}
                                />
                              ) : (
                                <ChevronUpIcon
                                  size={15}
                                  color={chevronColor}
                                />
                              )}
                            </HStack>
                          </TouchableOpacity>

                          {!isSubCollapsed && (
                            <View
                              style={[
                                styles.iosGroupedList,
                                { backgroundColor: iosGroupBg },
                              ]}
                            >
                              {sub.items.map((srv, idx) => (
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
                                      <Text
                                        size="sm"
                                        weight="semibold"
                                        style={styles.priceText}
                                      >
                                        {srv.priceNote ??
                                          `${srv.price.toLocaleString()} грн`}
                                      </Text>
                                    </HStack>
                                  </TouchableOpacity>
                                </View>
                              ))}
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </VStack>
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
  searchBarContainer: {
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 0,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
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
  subcategoryBlock: {
    gap: 6,
  },
  subcategoryHeader: {
    paddingHorizontal: 6,
    paddingVertical: 4,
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
  priceText: {
    color: "#2383E2",
  },
  flex1: {
    flex: 1,
  },
});
