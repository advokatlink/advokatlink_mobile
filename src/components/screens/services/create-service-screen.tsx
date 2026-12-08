import {
  Chip,
  FormScreenLayout,
  HStack,
  Input,
  Text,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { ServiceItem } from "@/data/mock-data";
import React, { useState } from "react";
import { ScrollView } from "react-native";
import { SERVICE_CATEGORIES } from "./services-list-screen";

interface CreateServiceScreenProps {
  onCancel: () => void;
  onSuccess: () => void;
}

export function CreateServiceScreen({
  onCancel,
  onSuccess,
}: CreateServiceScreenProps) {
  const { addService } = useAppData();

  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<ServiceItem["category"]>("Консультації");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("3000");
  const [priceNote, setPriceNote] = useState("");

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error("Помилка", "Вкажіть назву послуги.");
      return;
    }
    const numPrice = parseFloat(price) || 0;
    addService({
      title: title.trim(),
      category,
      description: description.trim() || "Юридична послуга",
      price: numPrice,
      priceNote: priceNote.trim() || undefined,
    });
    onSuccess();
    toast.success("Додано", "Нову послугу успішно додано до каталогу!");
  };

  return (
    <FormScreenLayout
      submitLabel="Створити"
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <Input
        label="Назва послуги"
        placeholder="Введіть назву послуги"
        value={title}
        onChangeText={setTitle}
      />

      <VStack space="xs">
        <Text size="xs" subtle weight="medium">
          Категорія
        </Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          <HStack space="xs">
            {SERVICE_CATEGORIES.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                selected={category === cat}
                onPress={() => setCategory(cat)}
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
        value={description}
        onChangeText={setDescription}
      />

      <Input
        label="Вартість (грн)"
        keyboardType="numeric"
        placeholder="0"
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
  );
}
