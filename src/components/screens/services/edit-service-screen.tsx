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
import { Alert, ScrollView } from "react-native";
import { SERVICE_CATEGORIES } from "./services-list-screen";

interface EditServiceScreenProps {
  service: ServiceItem;
  role: "lawyer" | "client" | null;
  onCancel: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

export function EditServiceScreen({
  service,
  role,
  onCancel,
  onSaved,
  onDeleted,
}: EditServiceScreenProps) {
  const { updateService, deleteService } = useAppData();

  const [title, setTitle] = useState(service.title);
  const [category, setCategory] = useState<ServiceItem["category"]>(
    service.category
  );
  const [description, setDescription] = useState(service.description);
  const [price, setPrice] = useState(String(service.price));
  const [priceNote, setPriceNote] = useState(service.priceNote ?? "");

  const handleSave = () => {
    if (!title.trim()) {
      toast.error("Помилка", "Вкажіть назву послуги.");
      return;
    }
    const numPrice = parseFloat(price) || service.price;
    updateService(service.id, {
      title: title.trim(),
      category,
      description: description.trim(),
      price: numPrice,
      priceNote: priceNote.trim() || undefined,
    });
    onSaved();
    toast.success("Збережено", "Дані послуги успішно оновлено!");
  };

  const handleDelete = () => {
    Alert.alert("Видалити послугу?", "Послугу буде приховано з каталогу.", [
      { text: "Скасувати", style: "cancel" },
      {
        text: "Видалити",
        style: "destructive",
        onPress: () => {
          deleteService(service.id);
          onDeleted();
          toast.success("Видалено", "Послугу видалено з каталогу.");
        },
      },
    ]);
  };

  return (
    <FormScreenLayout
      submitLabel="Зберегти зміни"
      onCancel={onCancel}
      onSubmit={handleSave}
      onDelete={role === "lawyer" ? handleDelete : undefined}
      deleteLabel="Видалити послугу"
    >
      <Input label="Назва послуги" value={title} onChangeText={setTitle} />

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
  );
}
