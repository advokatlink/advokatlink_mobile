import {
  ButtonText,
  FormScreenLayout,
  HStack,
  Input,
  ModalSheet,
  PrimaryButton,
  SecondaryButton,
  SelectDropdown,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { ServiceItem } from "@/data/mock-data";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, TouchableOpacity } from "react-native";

interface EditServiceScreenProps {
  service: ServiceItem;
  onSaved: () => void;
  onDelete?: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditServiceScreen({
  service,
  onSaved,
  onDelete,
  submitRef,
}: EditServiceScreenProps) {
  const { updateService, serviceCategories, addServiceCategory } =
    useAppData();
  const { colors } = useBaseTheme();

  const [title, setTitle] = useState(service.title);
  const [category, setCategory] = useState<string>(service.category);
  const [description, setDescription] = useState(service.description);
  const [price, setPrice] = useState(
    service.price > 0 ? String(service.price) : ""
  );
  const [priceNote, setPriceNote] = useState(service.priceNote ?? "");
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const categoryOptions = useMemo(
    () => serviceCategories.map((cat) => ({ value: cat, label: cat })),
    [serviceCategories]
  );

  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      toast.error("Помилка", "Вкажіть назву категорії.");
      return;
    }
    const existing = serviceCategories.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setCategory(existing);
      setNewCategoryName("");
      setIsAddCategoryOpen(false);
      toast.info("Категорія вже існує", `Обрано категорію «${existing}».`);
      return;
    }
    addServiceCategory(trimmed);
    setCategory(trimmed);
    setNewCategoryName("");
    setIsAddCategoryOpen(false);
    toast.success("Додано", `Категорію «${trimmed}» додано до списку.`);
  };

  const handleSave = useCallback(() => {
    if (!title.trim()) {
      toast.error("Помилка", "Вкажіть назву послуги.");
      return;
    }
    if (!category.trim()) {
      toast.error("Помилка", "Оберіть або додайте категорію послуги.");
      return;
    }
    const numPrice = price.trim() ? parseFloat(price) || 0 : 0;
    updateService(service.id, {
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      price: numPrice,
      priceNote: priceNote.trim() || undefined,
    });
    onSaved();
    toast.success("Збережено", "Дані послуги успішно оновлено!");
  }, [
    title,
    category,
    price,
    description,
    priceNote,
    service.id,
    updateService,
    onSaved,
  ]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSave;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSave]);

  return (
    <>
      <FormScreenLayout
        onDelete={onDelete}
        deleteLabel="Видалити послугу"
      >
        <Input label="Назва послуги" value={title} onChangeText={setTitle} />

        <VStack space="xs">
          <HStack style={styles.categoryHeaderRow}>
            <Text size="xs" weight="bold" style={{ color: colors.text }}>
              Категорія
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setIsAddCategoryOpen(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <HStack space="2xs" style={styles.addCategoryTrigger}>
                <PlusIcon size={14} color={colors.accent} />
                <Text
                  size="xs"
                  weight="semibold"
                  style={{ color: colors.accent }}
                >
                  Нова категорія
                </Text>
              </HStack>
            </TouchableOpacity>
          </HStack>

          <SelectDropdown
            placeholder="Оберіть категорію"
            options={categoryOptions}
            value={category}
            onChange={setCategory}
          />
        </VStack>

        <Input
          label="Опис"
          multiline
          numberOfLines={4}
          value={description}
          onChangeText={setDescription}
        />

        <Input
          label="Вартість (грн)"
          keyboardType="numeric"
          value={price}
          onChangeText={setPrice}
        />

        <Input
          label="Примітка до вартості (опціонально)"
          placeholder="Примітка"
          value={priceNote}
          onChangeText={setPriceNote}
        />
      </FormScreenLayout>

      <ModalSheet
        visible={isAddCategoryOpen}
        onClose={() => {
          setIsAddCategoryOpen(false);
          setNewCategoryName("");
        }}
        title="Нова категорія"
        footer={
          <>
            <SecondaryButton
              size="sm"
              onPress={() => {
                setIsAddCategoryOpen(false);
                setNewCategoryName("");
              }}
            >
              <ButtonText>Скасувати</ButtonText>
            </SecondaryButton>
            <PrimaryButton size="sm" onPress={handleAddCategory}>
              <ButtonText>Додати</ButtonText>
            </PrimaryButton>
          </>
        }
      >
        <Input
          label="Назва категорії"
          placeholder="Наприклад: Корпоративне право"
          value={newCategoryName}
          onChangeText={setNewCategoryName}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleAddCategory}
        />
      </ModalSheet>
    </>
  );
}

const styles = StyleSheet.create({
  categoryHeaderRow: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  addCategoryTrigger: {
    alignItems: "center",
  },
});
