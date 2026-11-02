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
import { EditIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { ServiceItem } from "@/data/mock-data";
import { useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface ServicesScreenProps {
  onOpenChatWithService?: (serviceTitle: string) => void;
}

export function ServicesScreen({ onOpenChatWithService }: ServicesScreenProps) {
  const { services, updateService, addService } = useAppData();
  const { role } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Modal state for editing (Lawyer mockup)
  const [editingService, setEditingService] = useState<ServiceItem | null>(
    null,
  );
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState("");

  const openEditModal = (service: ServiceItem) => {
    setEditingService(service);
    setEditTitle(service.title);
    setEditDesc(service.description);
    setEditPrice(String(service.price));
  };

  const handleSaveEdit = () => {
    if (!editingService || !editTitle.trim()) return;
    const numPrice = parseFloat(editPrice) || editingService.price;
    updateService(editingService.id, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      price: numPrice,
    });
    setEditingService(null);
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
                "Адвокат зв’яжеться з вами найближчим часом.",
              );
            }
          },
        },
      ],
    );
  };

  const modalBg = isDark ? "#1E293B" : "#FFFFFF";
  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <VStack space="md">
        {services.map((srv) => (
          <Card key={srv.id} variant="elevated" style={styles.serviceCard}>
            <VStack space="sm">
              <HStack style={styles.justifyBetween}>
                <Badge action="info">
                  <BadgeText action="info">{srv.category}</BadgeText>
                </Badge>
                <Text size="md" weight="bold" style={styles.priceText}>
                  {srv.priceNote ?? `${srv.price.toLocaleString()} грн`}
                </Text>
              </HStack>

              <Heading size="sm">{srv.title}</Heading>

              <Text size="xs" subtle style={styles.descText}>
                {srv.description}
              </Text>

              <HStack style={styles.justifyBetween}>
                {/* Lawyer Edit Button */}
                {role === "lawyer" && (
                  <TouchableOpacity
                    onPress={() => openEditModal(srv)}
                    activeOpacity={0.7}
                    style={styles.editActionRow}
                  >
                    <EditIcon size={16} color="#2563EB" />
                    <Text
                      size="xs"
                      weight="medium"
                      style={{ color: "#2563EB" }}
                    >
                      Редагувати
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Client Order Button */}
                {role === "client" && (
                  <Button
                    size="xs"
                    action="primary"
                    onPress={() => handleOrderService(srv)}
                  >
                    <ButtonText>Замовити послугу</ButtonText>
                  </Button>
                )}
              </HStack>
            </VStack>
          </Card>
        ))}
      </VStack>

      {/* EDIT MODAL (Lawyer Mockup) */}
      <Modal visible={Boolean(editingService)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
            <Heading size="md" style={styles.mb2}>
              Редагування послуги
            </Heading>

            <VStack space="sm">
              <VStack space="2xs">
                <Text size="xs" weight="medium">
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

              <VStack space="2xs">
                <Text size="xs" weight="medium">
                  Опис:
                </Text>
                <TextInput
                  multiline
                  numberOfLines={3}
                  value={editDesc}
                  onChangeText={setEditDesc}
                  style={[
                    styles.inputField,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                      minHeight: 70,
                      textAlignVertical: "top",
                    },
                  ]}
                />
              </VStack>

              <VStack space="2xs">
                <Text size="xs" weight="medium">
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
            </VStack>

            <HStack space="sm" style={styles.modalButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                onPress={() => setEditingService(null)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button size="sm" action="primary" onPress={handleSaveEdit}>
                <ButtonText>Зберегти зміни</ButtonText>
              </Button>
            </HStack>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  serviceCard: {
    padding: 16,
  },
  priceText: {
    color: "#1D4ED8",
  },
  descText: {
    lineHeight: 18,
  },
  editActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "100%",
    maxWidth: 480,
    borderRadius: 16,
    padding: 20,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  modalButtons: {
    marginTop: 18,
    justifyContent: "flex-end",
  },
  mb2: {
    marginBottom: 12,
  },
});
