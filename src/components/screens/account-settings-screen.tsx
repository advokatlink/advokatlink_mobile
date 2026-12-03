import {
  Badge,
  BadgeText,
  Box,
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
  BriefcaseIcon,
  FileTextIcon,
  LogoutIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
} from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface AccountSettingsScreenProps {
  onBack: () => void;
  onSwitchRole: () => void;
  editTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

export function AccountSettingsScreen({
  onSwitchRole,
  editTriggerRef,
}: AccountSettingsScreenProps) {
  const {
    role,
    user,
    isDemoMode,
    biometricsAvailable,
    biometricsEnabled,
    setBiometricsEnabled,
    updateProfile,
    deleteOwnAccount,
    signOut,
  } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  const profileData = {
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    email: user?.email ?? "",
    certificateNumber: user?.certificateNumber ?? "",
    certificateDate: user?.certificateDate ?? "",
    certificateIssuedBy: user?.certificateIssuedBy ?? "",
  };

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(profileData.name);
  const [editPhone, setEditPhone] = useState(profileData.phone);
  const [editEmail, setEditEmail] = useState(profileData.email);
  const [editCertNum, setEditCertNum] = useState(profileData.certificateNumber);
  const [editCertDate, setEditCertDate] = useState(profileData.certificateDate);
  const [editCertIssuer, setEditCertIssuer] = useState(
    profileData.certificateIssuedBy
  );

  useEffect(() => {
    if (editTriggerRef) {
      editTriggerRef.current = () => {
        setEditName(user?.name ?? "");
        setEditPhone(user?.phone ?? "");
        setEditEmail(user?.email ?? "");
        setEditCertNum(user?.certificateNumber ?? "");
        setEditCertDate(user?.certificateDate ?? "");
        setEditCertIssuer(user?.certificateIssuedBy ?? "");
        setIsEditOpen(true);
      };
    }
  }, [editTriggerRef, user]);

  const handleSaveProfile = async () => {
    const nextName = editName.trim() || profileData.name;
    const res = await updateProfile({
      name: nextName,
      phone: editPhone.trim(),
      certificateNumber: editCertNum.trim(),
      certificateDate: editCertDate.trim(),
      certificateIssuedBy: editCertIssuer.trim(),
    });
    if (res.error) {
      Alert.alert("Помилка", res.error);
      return;
    }
    setIsEditOpen(false);
    Alert.alert("Оновлено", "Дані акаунту успішно збережено!");
  };

  const handleLogout = () => {
    void signOut();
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
              Alert.alert("Помилка", res.error);
            }
          },
        },
      ]
    );
  };

  const modalBg = isDark ? "#1E293B" : "#FFFFFF";
  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* User profile card */}
      <Card variant="elevated" style={styles.profileCard}>
        <VStack space="md" style={styles.alignCenter}>
          <View
            style={[
              styles.avatarLarge,
              {
                backgroundColor: role === "lawyer" ? "#1D4ED820" : "#0F766E20",
              },
            ]}
          >
            <UserIcon
              size={40}
              color={role === "lawyer" ? "#2563EB" : "#0F766E"}
            />
          </View>

          <VStack space="2xs" style={styles.alignCenter}>
            <Heading size="lg" weight="bold">
              {profileData.name}
            </Heading>
            <Badge action={role === "lawyer" ? "info" : "success"}>
              <BadgeText action={role === "lawyer" ? "info" : "success"}>
                {role === "lawyer" ? "Адвокат" : "Клієнт"}
              </BadgeText>
            </Badge>
          </VStack>
        </VStack>
      </Card>

      {/* Lawyer certificate block (only for lawyer) */}
      {role === "lawyer" && (
        <VStack space="sm" style={styles.section}>
          <Text size="xs" weight="bold" subtle style={styles.sectionHeader}>
            СВІДОЦТВО АДВОКАТА
          </Text>

          <Card variant="elevated">
            <VStack space="sm">
              <HStack style={styles.infoRow}>
                <HStack space="sm" style={styles.alignCenter}>
                  <FileTextIcon
                    size={16}
                    color={isDark ? "#94A3B8" : "#64748B"}
                  />
                  <Text size="sm" subtle>
                    Номер свідоцтва
                  </Text>
                </HStack>
                <Text size="sm" weight="semibold">
                  {profileData.certificateNumber}
                </Text>
              </HStack>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
                ]}
              />

              <HStack style={styles.infoRow}>
                <HStack space="sm" style={styles.alignCenter}>
                  <Text size="sm" subtle>
                    Дата видачі
                  </Text>
                </HStack>
                <Text size="sm" weight="semibold">
                  {profileData.certificateDate}
                </Text>
              </HStack>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
                ]}
              />

              <VStack space="2xs">
                <Text size="xs" subtle>
                  Ким видано
                </Text>
                <Text size="sm" weight="semibold">
                  {profileData.certificateIssuedBy}
                </Text>
              </VStack>
            </VStack>
          </Card>
        </VStack>
      )}

      {/* Contact details */}
      <VStack space="sm" style={styles.section}>
        <Text size="xs" weight="bold" subtle style={styles.sectionHeader}>
          КОНТАКТНА ІНФОРМАЦІЯ
        </Text>

        <Card variant="elevated">
          <VStack space="sm">
            <HStack style={styles.infoRow}>
              <HStack space="sm" style={styles.alignCenter}>
                <PhoneIcon size={16} color={isDark ? "#94A3B8" : "#64748B"} />
                <Text size="sm" subtle>
                  Телефон
                </Text>
              </HStack>
              <Text size="sm" weight="semibold">
                {profileData.phone || "Не вказано"}
              </Text>
            </HStack>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
              ]}
            />

            <HStack style={styles.infoRow}>
              <HStack space="sm" style={styles.alignCenter}>
                <MailIcon size={16} color={isDark ? "#94A3B8" : "#64748B"} />
                <Text size="sm" subtle>
                  Email
                </Text>
              </HStack>
              <Text size="sm" weight="semibold">
                {profileData.email || "Не вказано"}
              </Text>
            </HStack>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
              ]}
            />

            <HStack style={styles.infoRow}>
              <HStack space="sm" style={styles.alignCenter}>
                <BriefcaseIcon
                  size={16}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
                <Text size="sm" subtle>
                  Статус
                </Text>
              </HStack>
              <Text size="sm" weight="semibold">
                {role === "lawyer"
                  ? "Практикуючий адвокат"
                  : "Активний довіритель"}
              </Text>
            </HStack>
          </VStack>
        </Card>
      </VStack>

      {/* Actions */}
      <VStack space="sm" style={styles.section}>
        <Text size="xs" weight="bold" subtle style={styles.sectionHeader}>
          КЕРУВАННЯ
        </Text>

        <Card variant="elevated">
          <VStack space="sm">
            {biometricsAvailable && (
              <>
                <HStack style={styles.actionRow}>
                  <VStack space="2xs" style={{ flex: 1, paddingRight: 12 }}>
                    <Text size="sm" weight="semibold">
                      Захист біометрією (FaceID / TouchID)
                    </Text>
                    <Text size="2xs" subtle>
                      Запитувати підтвердження при поверненні у застосунок
                    </Text>
                  </VStack>
                  <Switch
                    value={biometricsEnabled}
                    onValueChange={(val) => void setBiometricsEnabled(val)}
                  />
                </HStack>

                <View
                  style={[
                    styles.divider,
                    { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
                  ]}
                />
              </>
            )}

            {isDemoMode && (
              <>
                <TouchableOpacity
                  onPress={onSwitchRole}
                  activeOpacity={0.7}
                  style={styles.actionRow}
                >
                  <VStack space="2xs">
                    <Text size="sm" weight="semibold">
                      Змінити тестову роль
                    </Text>
                    <Text size="2xs" subtle>
                      Перемкнутися між кабінетом Адвоката та Клієнта
                    </Text>
                  </VStack>
                  <Text size="sm" weight="bold" style={{ color: "#2563EB" }}>
                    Змінити →
                  </Text>
                </TouchableOpacity>

                <View
                  style={[
                    styles.divider,
                    { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
                  ]}
                />
              </>
            )}

            <TouchableOpacity
              onPress={handleLogout}
              activeOpacity={0.7}
              style={styles.actionRow}
            >
              <HStack space="sm" style={styles.alignCenter}>
                <LogoutIcon size={18} color="#DC2626" />
                <Text size="sm" weight="semibold" style={{ color: "#DC2626" }}>
                  Вийти з кабінету
                </Text>
              </HStack>
            </TouchableOpacity>

            {!isDemoMode && (
              <>
                <View
                  style={[
                    styles.divider,
                    { backgroundColor: isDark ? "#334155" : "#E2E8F0" },
                  ]}
                />
                <TouchableOpacity
                  onPress={handleDeleteAccount}
                  activeOpacity={0.7}
                  style={styles.actionRow}
                >
                  <VStack space="2xs">
                    <Text
                      size="sm"
                      weight="semibold"
                      style={{ color: "#991B1B" }}
                    >
                      Видалити акаунт
                    </Text>
                    <Text size="2xs" subtle>
                      Деактивація профілю та відкликання доступу
                    </Text>
                  </VStack>
                </TouchableOpacity>
              </>
            )}
          </VStack>
        </Card>
      </VStack>

      <Box style={styles.footerNote}>
        <Text size="xs" subtle style={styles.textCenter}>
          «Мій адвокат» v1.0.0
        </Text>
      </Box>

      {/* Edit Profile Modal */}
      <Modal visible={isEditOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
            <Heading size="md" style={styles.mb2}>
              Редагувати акаунт
            </Heading>
            <ScrollView style={{ maxHeight: 380 }}>
              <VStack space="sm">
                <Text size="xs" subtle weight="medium">
                  Ім&apos;я / ПІБ:
                </Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Телефон:
                </Text>
                <TextInput
                  value={editPhone}
                  onChangeText={setEditPhone}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Email{!isDemoMode ? " (змінюється через Auth)" : ""}:
                </Text>
                <TextInput
                  value={editEmail}
                  onChangeText={setEditEmail}
                  editable={isDemoMode}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                      opacity: isDemoMode ? 1 : 0.6,
                    },
                  ]}
                />

                {role === "lawyer" && (
                  <>
                    <Text size="xs" subtle weight="medium">
                      Номер свідоцтва:
                    </Text>
                    <TextInput
                      value={editCertNum}
                      onChangeText={setEditCertNum}
                      style={[
                        styles.modalInput,
                        {
                          backgroundColor: inputBg,
                          color: inputColor,
                          borderColor: inputBorder,
                        },
                      ]}
                    />

                    <Text size="xs" subtle weight="medium">
                      Дата видачі:
                    </Text>
                    <TextInput
                      value={editCertDate}
                      onChangeText={setEditCertDate}
                      style={[
                        styles.modalInput,
                        {
                          backgroundColor: inputBg,
                          color: inputColor,
                          borderColor: inputBorder,
                        },
                      ]}
                    />

                    <Text size="xs" subtle weight="medium">
                      Ким видано:
                    </Text>
                    <TextInput
                      value={editCertIssuer}
                      onChangeText={setEditCertIssuer}
                      style={[
                        styles.modalInput,
                        {
                          backgroundColor: inputBg,
                          color: inputColor,
                          borderColor: inputBorder,
                        },
                      ]}
                    />
                  </>
                )}
              </VStack>
            </ScrollView>

            <HStack space="sm" style={styles.modalButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                onPress={() => setIsEditOpen(false)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button size="sm" action="primary" onPress={handleSaveProfile}>
                <ButtonText>Зберегти</ButtonText>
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
  profileCard: {
    padding: 20,
    marginBottom: 20,
    alignItems: "center",
  },
  alignCenter: {
    alignItems: "center",
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    marginLeft: 4,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  infoRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  divider: {
    height: 1,
    width: "100%",
    marginVertical: 4,
  },
  footerNote: {
    marginTop: 16,
    alignItems: "center",
  },
  textCenter: {
    textAlign: "center",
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
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
  },
  modalButtons: {
    marginTop: 16,
    justifyContent: "flex-end",
  },
  mb2: {
    marginBottom: 8,
  },
});
