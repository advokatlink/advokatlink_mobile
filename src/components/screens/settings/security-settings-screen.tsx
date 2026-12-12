import {
  ButtonText,
  Card,
  HStack,
  SecondaryButton,
  SectionHeader,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import {
  ChevronRight,
  Fingerprint,
  KeyRound,
  Trash2,
} from "lucide-react-native";
import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";

export function SecuritySettingsScreen() {
  const {
    user,
    isDemoMode,
    biometricsAvailable,
    biometricsEnabled,
    setBiometricsEnabled,
    requestPasswordReset,
    deleteOwnAccount,
  } = useRole();
  const { colors } = useBaseTheme();
  const [isSendingReset, setIsSendingReset] = useState(false);

  const handlePasswordReset = async () => {
    if (isDemoMode) {
      toast.info("Демо-режим", "Зміна пароля недоступна у демо-режимі.");
      return;
    }
    if (!user?.email) {
      toast.error("Помилка", "У профілі не вказано email.");
      return;
    }
    if (isSendingReset) return;
    setIsSendingReset(true);
    try {
      const res = await requestPasswordReset(user.email);
      if (res.error) {
        toast.error("Помилка", res.error);
        return;
      }
      toast.success(
        "Посилання надіслано",
        res.message ||
          "Перевірте пошту для встановлення нового пароля.",
      );
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Видалити акаунт?",
      "Ваш профіль та доступ до кабінету буде деактивовано. Юридичний архів справ збережеться згідно з політикою зберігання. Цю дію неможливо скасувати.",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити акаунт",
          style: "destructive",
          onPress: async () => {
            const res = await deleteOwnAccount();
            if (res.error) {
              toast.error("Помилка", res.error);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Вхід та захист" />
        <Card variant="elevated" style={styles.groupedCard}>
          <HStack style={styles.toggleRow}>
            <HStack space="sm" style={styles.rowLeft}>
              <Fingerprint
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <VStack space="2xs" style={styles.flex1}>
                <Text size="sm" weight="medium">
                  Біометрія (FaceID / TouchID)
                </Text>
                <Text size="2xs" subtle>
                  {biometricsAvailable
                    ? "Запитувати підтвердження при поверненні у застосунок"
                    : "Біометрія недоступна на цьому пристрої"}
                </Text>
              </VStack>
            </HStack>
            <Switch
              value={biometricsEnabled}
              disabled={!biometricsAvailable}
              onValueChange={(val) => void setBiometricsEnabled(val)}
            />
          </HStack>

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <TouchableOpacity
            onPress={() => void handlePasswordReset()}
            disabled={isSendingReset}
            activeOpacity={0.7}
            style={styles.navRow}
          >
            <HStack space="sm" style={styles.rowLeft}>
              <KeyRound
                size={18}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <VStack space="2xs" style={styles.flex1}>
                <Text size="sm" weight="medium">
                  Змінити пароль
                </Text>
                <Text size="2xs" subtle>
                  Надіслати посилання для скидання на {user?.email || "email"}
                </Text>
              </VStack>
            </HStack>
            <ChevronRight
              size={18}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </TouchableOpacity>
        </Card>
      </VStack>

      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Акаунт" />
        <SecondaryButton
          size="md"
          style={styles.deleteBtn}
          onPress={handleDeleteAccount}
        >
          <HStack space="xs" style={styles.centerRow}>
            <Trash2 size={16} color="#D44C47" strokeWidth={1.75} />
            <ButtonText style={styles.deleteBtnTxt}>Видалити акаунт</ButtonText>
          </HStack>
        </SecondaryButton>
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 20,
  },
  groupedCard: {
    padding: 0,
    overflow: "hidden",
  },
  toggleRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowLeft: {
    alignItems: "center",
    flex: 1,
    paddingRight: 10,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
  deleteBtn: {
    marginTop: 14,
    borderWidth: 0,
    backgroundColor: "#D44C471c",
  },
  deleteBtnTxt: {
    color: "#D44C47",
  },
  centerRow: {
    alignItems: "center",
  },
  flex1: {
    flex: 1,
  },
});
