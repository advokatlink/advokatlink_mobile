import {
  Avatar,
  Box,
  ButtonText,
  Card,
  DatePickerField,
  Divider,
  Heading,
  HStack,
  Input,
  ModalSheet,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SegmentedControl,
  splitFullName,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  BriefcaseIcon,
  LogoutIcon,
  MailIcon,
  PhoneIcon,
} from "@/components/ui/icons";
import { APP_NAME, APP_VERSION } from "@/constants/app";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import React, { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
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
  const { colors, themePreference, setThemePreference } = useBaseTheme();

  const profileData = {
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    email: user?.email ?? "",
    certificateNumber: user?.certificateNumber ?? "",
    certificateDate: user?.certificateDate ?? "",
    certificateIssuedBy: user?.certificateIssuedBy ?? "",
  };

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [editName, setEditName] = useState(profileData.name);
  const [editPhone, setEditPhone] = useState(profileData.phone);
  const [editEmail, setEditEmail] = useState(profileData.email);
  const [editCertNum, setEditCertNum] = useState(profileData.certificateNumber);
  const [editCertDate, setEditCertDate] = useState(profileData.certificateDate);
  const [editCertIssuer, setEditCertIssuer] = useState(
    profileData.certificateIssuedBy,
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
    if (isSavingProfile) return;
    setIsSavingProfile(true);
    try {
      const nextName = editName.trim() || profileData.name;
      const res = await updateProfile({
        name: nextName,
        phone: editPhone.trim(),
        certificateNumber: editCertNum.trim(),
        certificateDate: editCertDate.trim(),
        certificateIssuedBy: editCertIssuer.trim(),
      });
      if (res.error) {
        toast.error("Помилка", res.error);
        return;
      }
      setIsEditOpen(false);
      toast.success("Оновлено", "Дані акаунту успішно збережено!");
    } finally {
      setIsSavingProfile(false);
    }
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
              toast.error("Помилка", res.error);
            }
          },
        },
      ],
    );
  };

  const { firstName, lastName } = splitFullName(profileData.name);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <VStack space="md" style={styles.alignCenter}>
        <Avatar
            firstName={firstName}
            lastName={lastName}
            size={128}
            colorIndex={user?.avatarColorIndex}
          />

        <VStack space="2xs" style={styles.alignCenter}>
          <Heading size="lg" weight="bold">
            {profileData.name}
          </Heading>
        </VStack>
      </VStack>

      {role === "lawyer" && (
        <VStack space="xs" style={styles.section}>
          <SectionHeader title="Свідоцтво адвоката" />
          <Card variant="filled">
            <VStack space="sm">
              <HStack style={styles.infoRow}>
                <HStack space="sm" style={styles.alignCenter}>
                  <Text size="sm" subtle>
                    Номер
                  </Text>
                </HStack>
                <Text size="sm" weight="semibold">
                  {profileData.certificateNumber || "—"}
                </Text>
              </HStack>

              <Divider />

              <HStack style={styles.infoRow}>
                <Text size="sm" subtle>
                  Дата видачі
                </Text>
                <Text size="sm" weight="semibold">
                  {profileData.certificateDate || "—"}
                </Text>
              </HStack>

              <Divider />

              <VStack space="2xs">
                <Text size="xs" subtle>
                  Ким видано
                </Text>
                <Text size="sm" weight="semibold">
                  {profileData.certificateIssuedBy || "—"}
                </Text>
              </VStack>
            </VStack>
          </Card>
        </VStack>
      )}

      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Контактна інформація" />
        <Card variant="filled">
          <VStack space="sm">
            <HStack style={styles.infoRow}>
              <HStack space="sm" style={styles.alignCenter}>
                <PhoneIcon size={16} color={colors.textSecondary} />
                <Text size="sm" subtle>
                  Телефон
                </Text>
              </HStack>
              <Text size="sm" weight="semibold">
                {profileData.phone || "Не вказано"}
              </Text>
            </HStack>

            <Divider />

            <HStack style={styles.infoRow}>
              <HStack space="sm" style={styles.alignCenter}>
                <MailIcon size={16} color={colors.textSecondary} />
                <Text size="sm" subtle>
                  Email
                </Text>
              </HStack>
              <Text size="sm" weight="semibold">
                {profileData.email || "Не вказано"}
              </Text>
            </HStack>

            <Divider />

            <HStack style={styles.infoRow}>
              <HStack space="sm" style={styles.alignCenter}>
                <BriefcaseIcon size={16} color={colors.textSecondary} />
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

      <VStack space="xs" style={styles.section}>
        <SectionHeader title="Керування" />
        <Card variant="filled">
          <VStack space="sm">
            <VStack space="xs">
              <Text size="sm" weight="semibold">
                Тема оформлення
              </Text>
              <SegmentedControl
                options={[
                  { value: "system", label: "Системна" },
                  { value: "light", label: "Світла" },
                  { value: "dark", label: "Темна" },
                ]}
                value={themePreference}
                onChange={setThemePreference}
              />
            </VStack>
            <Divider />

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
                <Divider />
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
                  <Text
                    size="sm"
                    weight="semibold"
                    style={{ color: colors.accent }}
                  >
                    Змінити →
                  </Text>
                </TouchableOpacity>
                <Divider />
              </>
            )}

            <TouchableOpacity
              onPress={handleLogout}
              activeOpacity={0.7}
              style={styles.actionRow}
            >
              <HStack space="sm" style={styles.alignCenter}>
                <LogoutIcon size={18} color={colors.tags.error.text} />
                <Text
                  size="sm"
                  weight="semibold"
                  style={{ color: colors.tags.error.text }}
                >
                  Вийти з кабінету
                </Text>
              </HStack>
            </TouchableOpacity>

            <></>
          </VStack>
        </Card>

        <SecondaryButton
          size="md"
          style={styles.deleteBtn}
          onPress={handleDeleteAccount}
        >
          <ButtonText style={styles.deleteBtnTxt}>Видалити акаунт</ButtonText>
        </SecondaryButton>
      </VStack>

      <Box style={styles.footerNote}>
        <Text size="xs" subtle style={styles.textCenter}>
          «{APP_NAME}» v{APP_VERSION}
        </Text>
      </Box>

      <ModalSheet
        visible={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Редагувати акаунт"
        footer={
          <>
            <SecondaryButton size="sm" onPress={() => setIsEditOpen(false)}>
              <ButtonText>Скасувати</ButtonText>
            </SecondaryButton>
            <PrimaryButton
              size="sm"
              isLoading={isSavingProfile}
              onPress={() => void handleSaveProfile()}
            >
              <ButtonText>Зберегти</ButtonText>
            </PrimaryButton>
          </>
        }
      >
        <Input label="Ім'я / ПІБ" value={editName} onChangeText={setEditName} />
        <Input label="Телефон" value={editPhone} onChangeText={setEditPhone} />
        <Input
          label={`Email${!isDemoMode ? " (змінюється через Auth)" : ""}`}
          value={editEmail}
          onChangeText={setEditEmail}
          editable={isDemoMode}
          style={!isDemoMode ? { opacity: 0.6 } : undefined}
        />

        {role === "lawyer" && (
          <>
            <Input
              label="Номер свідоцтва"
              value={editCertNum}
              onChangeText={setEditCertNum}
            />
            <DatePickerField
              label="Дата видачі"
              format="dmy"
              value={editCertDate}
              onChange={setEditCertDate}
            />
            <Input
              label="Ким видано"
              value={editCertIssuer}
              onChangeText={setEditCertIssuer}
            />
          </>
        )}
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  deleteBtn: {
    marginTop: 16,
    borderWidth: 0,
    backgroundColor: "#D44C471c",
  },
  deleteBtnTxt: {
    color: "#D44C47",
  },
  profileCard: {
    padding: 20,
    marginBottom: 20,
    alignItems: "center",
  },
  alignCenter: {
    alignItems: "center",
    padding: 8,
  },
  section: {
    marginBottom: 20,
  },
  infoRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  footerNote: {
    marginTop: 12,
    alignItems: "center",
  },
  textCenter: {
    textAlign: "center",
  },
});
