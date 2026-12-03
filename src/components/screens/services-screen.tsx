import { toast } from "@/context/toast-context";
import {
  Badge,
  BadgeText,
  Button,
  ButtonText,
  Card,
  Chip,
  FormScreenLayout,
  Heading,
  Input,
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
  const { services, updateService, addService, deleteService } = useAppData();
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
      toast.error("Помилка", "Вкажіть назву послуги.");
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
    toast.success("Додано", "Нову послугу успішно додано до каталогу!");
  };

  const handleSaveEdit = () => {
    if (!activeService || !editTitle.trim()) {
      toast.error("Помилка", "Вкажіть назву послуги.");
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
    toast.success("Збережено", "Дані послуги успішно оновлено!");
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
              toast.success(
                "Запит надіслано",
                "Адвокат зв’яжеться з вами найближчим часом."
              );
            }
          },
        },
      ]
    );
  };

  const inputColor = isDark ? "#E3E3E3" : "#37352F";
  const inputBorder = isDark ? "#3C3C3C" : "#DFDFDC";

  // 1. FORM SCREEN: CREATE SERVICE
  if (isCreatingService) {
    return (
      <FormScreenLayout
        submitLabel="Створити"
        onCancel={() => setIsCreatingService(false)}
        onSubmit={handleCreateService}
      >
        <Input
          label="Назва послуги"
          placeholder="Введіть назву послуги"
          value={newTitle}
          onChangeText={setNewTitle}
        />

        <VStack space="xs">
          <Text size="xs" subtle weight="medium">
            Категорія
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
            <HStack space="xs">
              {SERVICE_CATEGORIES.map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  selected={newCategory === cat}
                  onPress={() => setNewCategory(cat)}
                />
              ))}
            </HStack>
          </ScrollView>
        </VStack>

        <Input
          label="Опис послуги"
          placeholder="Детальний опис послуги..."
          multiline
          numberOfLines={4}
          value={newDesc}
          onChangeText={setNewDesc}
        />

        <Input
          label="Вартість (грн)"
          keyboardType="numeric"
          placeholder="0"
          value={newPrice}
          onChangeText={setNewPrice}
        />

        <Input
          label="Примітка до вартості (опціонально)"
          placeholder="Примітка"
          value={newPriceNote}
          onChangeText={setNewPriceNote}
        />
      </FormScreenLayout>
    );
  }

  // 2. FORM SCREEN: EDIT SERVICE
  if (isEditingService && activeService) {
    const handleDeleteService = () => {
      Alert.alert(
        "Видалити послугу?",
        "Послугу буде приховано з каталогу.",
        [
          { text: "Скасувати", style: "cancel" },
          {
            text: "Видалити",
            style: "destructive",
            onPress: () => {
              deleteService(activeService.id);
              setIsEditingService(false);
              setSelectedServiceId(null);
              toast.success("Видалено", "Послугу видалено з каталогу.");
            },
          },
        ]
      );
    };

    return (
      <FormScreenLayout
        submitLabel="Зберегти зміни"
        onCancel={() => setIsEditingService(false)}
        onSubmit={handleSaveEdit}
        onDelete={role === "lawyer" ? handleDeleteService : undefined}
        deleteLabel="Видалити послугу"
      >
        <Input
          label="Назва послуги"
          value={editTitle}
          onChangeText={setEditTitle}
        />

        <VStack space="xs">
          <Text size="xs" subtle weight="medium">
            Категорія
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
            <HStack space="xs">
              {SERVICE_CATEGORIES.map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  selected={editCategory === cat}
                  onPress={() => setEditCategory(cat)}
                />
              ))}
            </HStack>
          </ScrollView>
        </VStack>

        <Input
          label="Опис"
          multiline
          numberOfLines={4}
          value={editDesc}
          onChangeText={setEditDesc}
        />

        <Input
          label="Вартість (грн)"
          keyboardType="numeric"
          value={editPrice}
          onChangeText={setEditPrice}
        />

        <Input
          label="Примітка до вартості (опціонально)"
          placeholder="Примітка"
          value={editPriceNote}
          onChangeText={setEditPriceNote}
        />
      </FormScreenLayout>
    );
  }

  // 3. DETAIL SCREEN: SERVICE DETAILS (Edit icon is in AppHeader)
  if (activeService) {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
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

  const chevronColor = isDark ? "#9B9A97" : "#9B9A97";
  const iosGroupBg = isDark ? "#202020" : "#FFFFFF";
  const iosSeparatorColor = isDark ? "#2F2F2F" : "#E9E9E7";
  const searchBarBg = isDark ? "#252525" : "#F7F6F3";

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      {/* Top Search Field (iOS style) */}
      <HStack
        space="xs"
        style={[
          styles.searchBarContainer,
          {
            backgroundColor: searchBarBg,
            borderColor: normalizedQuery ? "#2383E2" : inputBorder,
          },
        ]}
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
    borderRadius: 8,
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
    borderRadius: 8,
  },
  divider: {
    height: 1,
    width: "100%",
  },
  priceText: {
    color: "#2383E2",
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
