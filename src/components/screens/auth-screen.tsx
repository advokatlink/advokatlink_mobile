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
import { BriefcaseIcon, MailIcon } from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export function AuthScreen() {
  const {
    isSupabaseConfigured,
    needsInvite,
    onboardingStep,
    pendingInviteCode,
    user,
    biometricsAvailable,
    isLocked,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithPassword,
    completePasswordSetup,
    finishBiometricsOnboarding,
    acceptInvite,
    signOut,
    setBiometricsEnabled,
    unlockWithBiometrics,
  } = useRole();

  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Default tab #1: Email + Password; tab #2: Login with OTP from invite email
  const [authTab, setAuthTab] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");

  // First-login password creation state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [inviteCodeInput, setInviteCodeInput] = useState<string | null>(null);
  const inviteCode = inviteCodeInput ?? pendingInviteCode ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Auto-trigger biometric prompt when locked
  useEffect(() => {
    if (isLocked) {
      void unlockWithBiometrics();
    }
  }, [isLocked, unlockWithBiometrics]);

  const bgScreen = isDark ? "#0F172A" : "#F8FAFC";
  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const placeholderColor = isDark ? "#64748B" : "#94A3B8";
  const tabBg = isDark ? "#1E293B" : "#E2E8F0";
  const activeTabBg = isDark ? "#334155" : "#FFFFFF";

  // 1. BIOMETRIC LOCK OVERLAY
  if (isLocked) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: bgScreen }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.lockContainer}>
          <Card variant="elevated" style={styles.lockCard}>
            <VStack space="md" style={styles.alignCenter}>
              <View style={styles.iconCircle}>
                <BriefcaseIcon size={32} color="#2563EB" />
              </View>
              <Heading size="xl" weight="bold" style={styles.textCenter}>
                Мій адвокат
              </Heading>
              <Text size="sm" subtle style={styles.textCenter}>
                Підтвердіть особу за допомогою біометрії для доступу до кабінету.
              </Text>
              <Button
                size="lg"
                action="primary"
                style={styles.fullWidth}
                onPress={() => void unlockWithBiometrics()}
              >
                <ButtonText>Розблокувати</ButtonText>
              </Button>
              <TouchableOpacity onPress={() => void signOut()}>
                <Text size="xs" style={styles.linkDanger}>
                  Вийти з акаунту
                </Text>
              </TouchableOpacity>
            </VStack>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  // 2. ONBOARDING STEP 1: CREATE PERMANENT PASSWORD AFTER FIRST OTP LOGIN
  if (onboardingStep === "set_password") {
    const handleCreatePassword = async () => {
      setErrorMsg(null);
      if (newPassword.length < 8) {
        setErrorMsg("Пароль має містити щонайменше 8 символів.");
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg("Паролі не співпадають.");
        return;
      }
      setSubmitting(true);
      const res = await completePasswordSetup(newPassword);
      setSubmitting(false);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setNewPassword("");
        setConfirmPassword("");
      }
    };

    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: bgScreen }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex1}
        >
          <ScrollView contentContainerStyle={styles.scrollContainer}>
            <VStack space="sm" style={styles.headerSection}>
              <Badge action="info">
                <BadgeText action="info">Крок 1 з 2</BadgeText>
              </Badge>
              <Heading size="2xl" weight="extrabold" style={styles.textCenter}>
                Створіть пароль для входу
              </Heading>
              <Text size="sm" subtle style={styles.textCenter}>
                Вітаємо, {user?.email}! Встановіть постійний пароль, щоб
                надалі швидко входити у застосунок.
              </Text>
            </VStack>

            <Card variant="elevated">
              <VStack space="md">
                <VStack space="xs">
                  <Text size="xs" weight="semibold" subtle>
                    Новий пароль (мінімум 8 символів)
                  </Text>
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="••••••••"
                    placeholderTextColor={placeholderColor}
                    secureTextEntry
                    autoCapitalize="none"
                    style={[
                      styles.input,
                      {
                        backgroundColor: inputBg,
                        borderColor: inputBorder,
                        color: inputColor,
                      },
                    ]}
                  />
                </VStack>

                <VStack space="xs">
                  <Text size="xs" weight="semibold" subtle>
                    Підтвердіть пароль
                  </Text>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="••••••••"
                    placeholderTextColor={placeholderColor}
                    secureTextEntry
                    autoCapitalize="none"
                    style={[
                      styles.input,
                      {
                        backgroundColor: inputBg,
                        borderColor: inputBorder,
                        color: inputColor,
                      },
                    ]}
                  />
                </VStack>

                {errorMsg && (
                  <Box style={styles.errorBox}>
                    <Text size="xs" style={styles.errorText}>
                      {errorMsg}
                    </Text>
                  </Box>
                )}

                <Button
                  size="lg"
                  action="primary"
                  disabled={submitting}
                  onPress={() => void handleCreatePassword()}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <ButtonText>Зберегти пароль та продовжити</ButtonText>
                  )}
                </Button>
              </VStack>
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // 3. ONBOARDING STEP 2: OFFER BIOMETRICS SETUP (OR SKIP)
  if (onboardingStep === "setup_biometrics") {
    const handleEnableBiometrics = async () => {
      setSubmitting(true);
      await setBiometricsEnabled(true);
      setSubmitting(false);
      finishBiometricsOnboarding();
    };

    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: bgScreen }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.lockContainer}>
          <Card variant="elevated" style={styles.lockCard}>
            <VStack space="md" style={styles.alignCenter}>
              <Badge action="success">
                <BadgeText action="success">Крок 2 з 2</BadgeText>
              </Badge>
              <View style={styles.iconCircle}>
                <BriefcaseIcon size={32} color="#2563EB" />
              </View>
              <Heading size="xl" weight="bold" style={styles.textCenter}>
                Підключити біометрію?
              </Heading>
              <Text size="sm" subtle style={styles.textCenter}>
                {biometricsAvailable
                  ? "Використовуйте FaceID або TouchID, щоб не вводити пароль при кожному вході в застосунок."
                  : "Біометрія недоступна на цьому пристрої, ви можете перейти одразу до кабінету."}
              </Text>

              {biometricsAvailable && (
                <Button
                  size="lg"
                  action="primary"
                  style={styles.fullWidth}
                  disabled={submitting}
                  onPress={() => void handleEnableBiometrics()}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <ButtonText>Підключити біометрію</ButtonText>
                  )}
                </Button>
              )}

              <Button
                size="lg"
                variant="outline"
                action="default"
                style={styles.fullWidth}
                disabled={submitting}
                onPress={finishBiometricsOnboarding}
              >
                <ButtonText>
                  {biometricsAvailable ? "Пропустити" : "Перейти до кабінету"}
                </ButtonText>
              </Button>
            </VStack>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setErrorMsg("Введіть коректну адресу електронної пошти.");
      return;
    }
    setResendingOtp(true);
    const res = await sendEmailOtp(trimmed);
    setResendingOtp(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setInfoMsg(
        "Новий 6-значний OTP-код надіслано на вашу пошту. Перевірте вхідні."
      );
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmed = email.trim();
    const cleanCode = otpCode.replace(/\s+/g, "");
    if (!trimmed || !trimmed.includes("@")) {
      setErrorMsg("Введіть вашу електронну пошту.");
      return;
    }
    if (cleanCode.length < 6) {
      setErrorMsg("Введіть 6-значний OTP-код із листа-запрошення.");
      return;
    }
    setSubmitting(true);
    const res = await verifyEmailOtp(trimmed, cleanCode);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    }
  };

  const handlePasswordSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg("Введіть email та пароль.");
      return;
    }
    setSubmitting(true);
    const res = await signInWithPassword(email, password);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleAcceptInvite = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const clean = inviteCode.trim().toUpperCase();
    if (!clean) {
      setErrorMsg("Введіть код запрошення (наприклад, ML-XXXX-XXXX).");
      return;
    }
    setSubmitting(true);
    const res = await acceptInvite(clean);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    }
  };

  // 4. FALLBACK INVITE SCREEN (if user has no workspace membership yet)
  if (needsInvite) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: bgScreen }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex1}
        >
          <ScrollView contentContainerStyle={styles.scrollContainer}>
            <VStack space="sm" style={styles.headerSection}>
              <Heading size="2xl" weight="extrabold" style={styles.textCenter}>
                Підключення до кабінету
              </Heading>
              <Text size="sm" subtle style={styles.textCenter}>
                Ви увійшли як {user?.email}, але до вашого акаунту ще не
                прив&apos;язано робочий простір. Введіть код запрошення.
              </Text>
            </VStack>

            <Card variant="elevated">
              <VStack space="md">
                <VStack space="xs">
                  <Text size="xs" weight="semibold" subtle>
                    Код запрошення
                  </Text>
                  <TextInput
                    value={inviteCode}
                    onChangeText={setInviteCodeInput}
                    placeholder="ML-XXXX-XXXX"
                    placeholderTextColor={placeholderColor}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    style={[
                      styles.input,
                      {
                        backgroundColor: inputBg,
                        borderColor: inputBorder,
                        color: inputColor,
                      },
                    ]}
                  />
                </VStack>

                {errorMsg && (
                  <Box style={styles.errorBox}>
                    <Text size="xs" style={styles.errorText}>
                      {errorMsg}
                    </Text>
                  </Box>
                )}

                <Button
                  size="lg"
                  action="primary"
                  disabled={submitting}
                  onPress={() => void handleAcceptInvite()}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <ButtonText>Прийняти запрошення</ButtonText>
                  )}
                </Button>

                <TouchableOpacity
                  onPress={() => void signOut()}
                  style={styles.centerBtn}
                >
                  <Text size="xs" style={styles.linkDanger}>
                    Вийти та змінити акаунт
                  </Text>
                </TouchableOpacity>
              </VStack>
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // 5. MAIN AUTH SCREEN (Tab 1 default: Email + Password; Tab 2: OTP Login)
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bgScreen }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex1}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <VStack space="sm" style={styles.headerSection}>
            <View style={styles.iconCircle}>
              <BriefcaseIcon size={30} color="#2563EB" />
            </View>
            <Heading size="3xl" weight="extrabold" style={styles.textCenter}>
              Мій адвокат
            </Heading>
            <Text size="sm" subtle style={styles.textCenter}>
              Захищений кабінет взаємодії адвоката та довірителя
            </Text>
          </VStack>

          {!isSupabaseConfigured && (
            <Box style={styles.warnBox}>
              <Text size="xs" weight="semibold" style={styles.warnTitle}>
                Supabase ще не підключено (.env.local не знайдено)
              </Text>
              <Text size="xs" style={styles.warnText}>
                Додайте EXPO_PUBLIC_SUPABASE_URL та
                EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY у .env.local.
              </Text>
            </Box>
          )}

          {isSupabaseConfigured && (
            <Card variant="elevated" style={styles.authCard}>
              <VStack space="md">
                {/* Auth mode switcher: Password (default) vs OTP (first login / invite) */}
                <View style={[styles.tabRow, { backgroundColor: tabBg }]}>
                  <TouchableOpacity
                    style={[
                      styles.tabButton,
                      authTab === "password" && {
                        backgroundColor: activeTabBg,
                      },
                    ]}
                    onPress={() => {
                      setAuthTab("password");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                  >
                    <Text
                      size="xs"
                      weight={authTab === "password" ? "bold" : "medium"}
                    >
                      Email та пароль
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.tabButton,
                      authTab === "otp" && { backgroundColor: activeTabBg },
                    ]}
                    onPress={() => {
                      setAuthTab("otp");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                  >
                    <Text
                      size="xs"
                      weight={authTab === "otp" ? "bold" : "medium"}
                    >
                      Увійти за OTP
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Email Input */}
                <VStack space="xs">
                  <Text size="xs" weight="semibold" subtle>
                    Електронна пошта
                  </Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="name@example.com"
                    placeholderTextColor={placeholderColor}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[
                      styles.input,
                      {
                        backgroundColor: inputBg,
                        borderColor: inputBorder,
                        color: inputColor,
                      },
                    ]}
                  />
                </VStack>

                {/* TAB 1 (DEFAULT): EMAIL + PASSWORD */}
                {authTab === "password" && (
                  <>
                    <VStack space="xs">
                      <Text size="xs" weight="semibold" subtle>
                        Пароль
                      </Text>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="••••••••"
                        placeholderTextColor={placeholderColor}
                        secureTextEntry
                        autoCapitalize="none"
                        style={[
                          styles.input,
                          {
                            backgroundColor: inputBg,
                            borderColor: inputBorder,
                            color: inputColor,
                          },
                        ]}
                      />
                    </VStack>

                    {errorMsg && (
                      <Box style={styles.errorBox}>
                        <Text size="xs" style={styles.errorText}>
                          {errorMsg}
                        </Text>
                      </Box>
                    )}

                    <Button
                      size="lg"
                      action="primary"
                      disabled={submitting}
                      onPress={() => void handlePasswordSignIn()}
                    >
                      {submitting ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <ButtonText>Увійти</ButtonText>
                      )}
                    </Button>
                  </>
                )}

                {/* TAB 2: LOGIN WITH INVITE OTP */}
                {authTab === "otp" && (
                  <>
                    <VStack space="xs">
                      <Text size="xs" weight="semibold" subtle>
                        6-значний OTP-код із листа
                      </Text>
                      <TextInput
                        value={otpCode}
                        onChangeText={setOtpCode}
                        placeholder="••••••••"
                        placeholderTextColor={placeholderColor}
                        keyboardType="number-pad"
                        maxLength={8}
                        style={[
                          styles.input,
                          styles.otpInput,
                          {
                            backgroundColor: inputBg,
                            borderColor: inputBorder,
                            color: inputColor,
                          },
                        ]}
                      />
                    </VStack>

                    {infoMsg && (
                      <Box style={styles.infoBox}>
                        <Text size="xs" style={styles.infoText}>
                          {infoMsg}
                        </Text>
                      </Box>
                    )}

                    {errorMsg && (
                      <Box style={styles.errorBox}>
                        <Text size="xs" style={styles.errorText}>
                          {errorMsg}
                        </Text>
                      </Box>
                    )}

                    <Button
                      size="lg"
                      action="primary"
                      disabled={submitting}
                      onPress={() => void handleVerifyOtp()}
                    >
                      {submitting ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <HStack space="xs" style={styles.alignCenter}>
                          <MailIcon size={16} color="#FFFFFF" />
                          <ButtonText>Увійти за OTP</ButtonText>
                        </HStack>
                      )}
                    </Button>

                    <TouchableOpacity
                      disabled={resendingOtp}
                      onPress={() => void handleSendOtp()}
                      style={styles.centerBtn}
                    >
                      <Text size="xs" style={styles.linkPrimary}>
                        {resendingOtp
                          ? "Надсилаємо код..."
                          : "Надіслати новий OTP-код на пошту"}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                <Text size="2xs" subtle style={styles.textCenter}>
                  Вперше заходите за запрошенням? Оберіть «Увійти за OTP» та
                  введіть код із листа.
                </Text>
              </VStack>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 44,
    maxWidth: 480,
    alignSelf: "center",
    width: "100%",
  },
  headerSection: {
    alignItems: "center",
    marginBottom: 24,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#2563EB18",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  textCenter: {
    textAlign: "center",
  },
  alignCenter: {
    alignItems: "center",
  },
  fullWidth: {
    width: "100%",
  },
  authCard: {
    marginBottom: 16,
  },
  tabRow: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  otpInput: {
    letterSpacing: 8,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
  },
  errorBox: {
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    padding: 10,
  },
  errorText: {
    color: "#B91C1C",
  },
  infoBox: {
    backgroundColor: "#DBEAFE",
    borderRadius: 8,
    padding: 10,
  },
  infoText: {
    color: "#1E40AF",
  },
  warnBox: {
    backgroundColor: "#FEF3C7",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 4,
  },
  warnTitle: {
    color: "#92400E",
  },
  warnText: {
    color: "#92400E",
  },
  centerBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  linkPrimary: {
    color: "#2563EB",
    fontWeight: "600",
  },
  linkDanger: {
    color: "#DC2626",
    fontWeight: "600",
  },
  lockContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    maxWidth: 420,
    alignSelf: "center",
    width: "100%",
  },
  lockCard: {
    paddingVertical: 12,
  },
});
