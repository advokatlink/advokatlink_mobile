import {
  Badge,
  BadgeText,
  Button,
  ButtonText,
  Card,
  Heading,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  SearchIcon,
  XIcon,
} from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { ServiceItem } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export interface ServicesNavState {
  mode: "list" | "detail" | "create" | "edit";
  serviceTitle?: string | null;
}

interface ServicesScreenProps {
  onOpenChatWithService?: (serviceTitle: string) => void;
  onServicesNavChange?: (nav: ServicesNavState) => void;
  activeServicesNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

const SERVICE_CATEGORIES: ServiceItem["category"][] = [
  "Судовий процес",
  "Консультації",
  "Документи",
  "Слідчі дії",
];

export function ServicesScreen({
  onOpenChatWithService,
  onServicesNavChange,
  activeServicesNavRef,
  headerActionRef,
}: ServicesScreenProps) {
  const { services, updateService, addService } = useAppData();
  const { role } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Collapsible categories & subcategories state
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

  // Navigation sub-screens state
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    null
  );
  const [isCreatingService, setIsCreatingService] = useState(false);
  const [isEditingService, setIsEditingService] = useState(false);

  // Create form state
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] =
    useState<ServiceItem["category"]>("Консультації");
  const [newDesc, setNewDesc] = useState("");
  const [newPrice, setNewPrice] = useState("3000");
  const [newPriceNote, setNewPriceNote] = useState("");

  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] =
    useState<ServiceItem["category"]>("Консультації");
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editPriceNote, setEditPriceNote] = useState("");

  const activeService: ServiceItem | null = selectedServiceId
    ? services.find((s) => s.id === selectedServiceId) ?? null
    : null;

  const handleOpenEditService = useCallback((service: ServiceItem) => {
    setEditTitle(service.title);
    setEditCategory(service.category);
    setEditDesc(service.description);
    setEditPrice(String(service.price));
    setEditPriceNote(service.priceNote ?? "");
    setIsEditingService(true);
  }, []);

  // Sync navigation state with AppHeader
  useEffect(() => {
    let mode: ServicesNavState["mode"] = "list";
    if (isCreatingService) {
      mode = "create";
    } else if (isEditingService && activeService) {
      mode = "edit";
    } else if (activeService) {
      mode = "detail";
    }
    onServicesNavChange?.({
      mode,
      serviceTitle: activeService?.title ?? null,
    });
  }, [isCreatingService, isEditingService, activeService, onServicesNavChange]);

  // Provide back button handler for AppHeader
  useEffect(() => {
    if (activeServicesNavRef) {
      activeServicesNavRef.current = () => {
        if (isEditingService) {
          setIsEditingService(false);
          return true;
        }
        if (isCreatingService) {
          setIsCreatingService(false);
          return true;
        }
        if (selectedServiceId) {
          setSelectedServiceId(null);
          return true;
        }
        return false;
      };
    }
  }, [
    isEditingService,
    isCreatingService,
    selectedServiceId,
    activeServicesNavRef,
  ]);

  // Provide right button handler (+ on list, Edit on service detail)
  useEffect(() => {
    if (!headerActionRef) return;
    if (isCreatingService || isEditingService) {
      headerActionRef.current = null;
      return;
    }
    if (activeService) {
      headerActionRef.current = () => handleOpenEditService(activeService);
      return;
    }
    headerActionRef.current = () => {
      setNewTitle("");
      setNewCategory("Консультації");
      setNewDesc("");
      setNewPrice("3000");
      setNewPriceNote("");
      setIsCreatingService(true);
    };
  }, [
    headerActionRef,
    isCreatingService,
    isEditingService,
    activeService,
    handleOpenEditService,
  ]);

  const handleCreateService = () => {
    if (!newTitle.trim()) {
      Alert.alert("Помилка", "Вкажіть назву послуги.");
      return;
    }
    const numPrice = parseFloat(newPrice) || 0;
    addService({
      title: newTitle.trim(),
      category: newCategory,
      description: newDesc.trim() || "Юридична послуга",
      price: numPrice,
      priceNote: newPriceNote.trim() || undefined,
    });
    setIsCreatingService(false);
    Alert.alert("Додано", "Нову послугу успішно додано до каталогу!");
  };

  const handleSaveEdit = () => {
    if (!activeService || !editTitle.trim()) {
      Alert.alert("Помилка", "Вкажіть назву послуги.");
      return;
    }
    const numPrice = parseFloat(editPrice) || activeService.price;
    updateService(activeService.id, {
      title: editTitle.trim(),
      category: editCategory,
      description: editDesc.trim(),
      price: numPrice,
      priceNote: editPriceNote.trim() || undefined,
    });
    setIsEditingService(false);
    Alert.alert("Збережено", "Дані послуги успішно оновлено!");
  };

  const handleOrderService = (srv: ServiceItem) => {
    Alert.alert(
      "Замовлення послуги",
      `Бажаєте надіслати запит адвокату на послугу: «${srv.title}» (${srv.price.toLocaleString()} грн)?`,
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Перейти в чат",
          onPress: () => {
            if (onOpenChatWithService) {
              onOpenChatWithService(srv.title);
            } else {
              Alert.alert(
                "Запит надіслано",
                "Адвокат зв’яжеться з вами найближчим часом."
              );
            }
          },
        },
      ]
    );
  };

  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";

  // 1. FORM SCREEN: CREATE SERVICE
  if (isCreatingService) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Card variant="elevated" style={styles.detailCard}>
          <VStack space="md">
            <Heading size="md">Нова послуга</Heading>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Назва послуги:
              </Text>
              <TextInput
                placeholder="напр. Підготовка позовної заяви"
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={newTitle}
                onChangeText={setNewTitle}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Категорія:
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <HStack space="xs">
                  {SERVICE_CATEGORIES.map((cat) => {
                    const isSelected = newCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setNewCategory(cat)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? "#1E3A8A"
                                : "#DBEAFE"
                              : inputBg,
                            borderColor: isSelected ? "#2563EB" : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="xs"
                          weight={isSelected ? "bold" : "normal"}
                          style={{
                            color: isSelected
                              ? isDark
                                ? "#93C5FD"
                                : "#1D4ED8"
                              : isDark
                              ? "#CBD5E1"
                              : "#475569",
                          }}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </HStack>
              </ScrollView>
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Опис послуги:
              </Text>
              <TextInput
                placeholder="Детальний опис послуги та що входить у вартість..."
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                multiline
                numberOfLines={4}
                value={newDesc}
                onChangeText={setNewDesc}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                    minHeight: 90,
                    textAlignVertical: "top",
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Вартість (грн):
              </Text>
              <TextInput
                keyboardType="numeric"
                placeholder="3000"
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={newPrice}
                onChangeText={setNewPrice}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Примітка до вартості (опціонально):
              </Text>
              <TextInput
                placeholder="напр. від 3 000 грн / за годину"
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={newPriceNote}
                onChangeText={setNewPriceNote}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <HStack space="sm" style={styles.formButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                style={styles.flex1}
                onPress={() => setIsCreatingService(false)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button
                size="sm"
                action="primary"
                style={styles.flex1}
                onPress={handleCreateService}
              >
                <ButtonText>Створити</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </Card>
      </ScrollView>
    );
  }

  // 2. FORM SCREEN: EDIT SERVICE
  if (isEditingService && activeService) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Card variant="elevated" style={styles.detailCard}>
          <VStack space="md">
            <Heading size="md">Редагувати послугу</Heading>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Назва послуги:
              </Text>
              <TextInput
                value={editTitle}
                onChangeText={setEditTitle}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Категорія:
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <HStack space="xs">
                  {SERVICE_CATEGORIES.map((cat) => {
                    const isSelected = editCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setEditCategory(cat)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? "#1E3A8A"
                                : "#DBEAFE"
                              : inputBg,
                            borderColor: isSelected ? "#2563EB" : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="xs"
                          weight={isSelected ? "bold" : "normal"}
                          style={{
                            color: isSelected
                              ? isDark
                                ? "#93C5FD"
                                : "#1D4ED8"
                              : isDark
                              ? "#CBD5E1"
                              : "#475569",
                          }}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </HStack>
              </ScrollView>
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Опис:
              </Text>
              <TextInput
                multiline
                numberOfLines={4}
                value={editDesc}
                onChangeText={setEditDesc}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                    minHeight: 90,
                    textAlignVertical: "top",
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Вартість (грн):
              </Text>
              <TextInput
                keyboardType="numeric"
                value={editPrice}
                onChangeText={setEditPrice}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Примітка до вартості (опціонально):
              </Text>
              <TextInput
                placeholder="напр. від 3 000 грн"
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={editPriceNote}
                onChangeText={setEditPriceNote}
                style={[
                  styles.inputField,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
            </VStack>

            <HStack space="sm" style={styles.formButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                style={styles.flex1}
                onPress={() => setIsEditingService(false)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button
                size="sm"
                action="primary"
                style={styles.flex1}
                onPress={handleSaveEdit}
              >
                <ButtonText>Зберегти зміни</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </Card>
      </ScrollView>
    );
  }

  // 3. DETAIL SCREEN: SERVICE DETAILS (Edit icon is in AppHeader)
  if (activeService) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <VStack space="md">
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <HStack style={styles.justifyBetween}>
                <Badge action="info">
                  <BadgeText action="info">{activeService.category}</BadgeText>
                </Badge>
              </HStack>

              <VStack space="2xs">
                <Text size="2xs" subtle weight="semibold">
                  НАЗВА ПОСЛУГИ
                </Text>
                <Heading size="lg">{activeService.title}</Heading>
              </VStack>

              <View
                style={[styles.divider, { backgroundColor: inputBorder }]}
              />

              <VStack space="2xs">
                <Text size="2xs" subtle weight="semibold">
                  ВАРТІСТЬ ПОСЛУГИ
                </Text>
                <Heading size="xl" style={styles.priceText}>
                  {activeService.priceNote ??
                    `${activeService.price.toLocaleString()} грн`}
                </Heading>
              </VStack>

              <View
                style={[styles.divider, { backgroundColor: inputBorder }]}
              />

              <VStack space="2xs">
                <Text size="2xs" subtle weight="semibold">
                  ДЕТАЛЬНИЙ ОПИС
                </Text>
                <Text size="sm" style={styles.descText}>
                  {activeService.description}
                </Text>
              </VStack>
            </VStack>
          </Card>

          {role === "client" && (
            <Button
              size="md"
              action="primary"
              onPress={() => handleOrderService(activeService)}
            >
              <ButtonText>Замовити послугу</ButtonText>
            </Button>
          )}
        </VStack>
      </ScrollView>
    );
  }

  // 4. LIST SCREEN: COLLAPSIBLE CATEGORIES & SUBCATEGORIES + COMPACT SERVICE ITEMS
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

  const chevronColor = isDark ? "#94A3B8" : "#8E8E93";
  const iosGroupBg = isDark ? "#1E293B" : "#FFFFFF";
  const iosSeparatorColor = isDark ? "#334155" : "#E5E5EA";
  const searchBarBg = isDark ? "#1E293B" : "#F1F5F9";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top Search Field (iOS style) */}
      <HStack
        space="xs"
        style={[
          styles.searchBarContainer,
          {
            backgroundColor: searchBarBg,
            borderColor: normalizedQuery ? "#2563EB" : inputBorder,
          },
        ]}
      >
        <SearchIcon size={16} color={isDark ? "#94A3B8" : "#64748B"} />
        <TextInput
          placeholder="Пошук послуги..."
          placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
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
            <XIcon size={16} color={isDark ? "#94A3B8" : "#64748B"} />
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
                {/* Category Collapsible Header (iOS native section header, no border) */}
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

                {/* Subcategories inside expanded category */}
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
                                    color: isDark ? "#94A3B8" : "#6B7280",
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
                                <ChevronDownIcon size={15} color={chevronColor} />
                              ) : (
                                <ChevronUpIcon size={15} color={chevronColor} />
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
                                    onPress={() => setSelectedServiceId(srv.id)}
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
  serviceCard: {
    padding: 16,
  },
  searchBarContainer: {
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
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
    borderRadius: 12,
    overflow: "hidden",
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
  detailCard: {
    padding: 18,
    borderRadius: 14,
  },
  divider: {
    height: 1,
    width: "100%",
  },
  priceText: {
    color: "#1D4ED8",
  },
  descText: {
    lineHeight: 20,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  formButtons: {
    marginTop: 12,
  },
  flex1: {
    flex: 1,
  },
});
