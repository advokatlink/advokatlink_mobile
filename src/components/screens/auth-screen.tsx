import {
  Badge,
  BadgeText,
  Button,
  ButtonIcon,
  ButtonText,
  Callout,
  Card,
  Heading,
  Input,
  SegmentedControl,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { BriefcaseIcon, EyeIcon, EyeOffIcon, MailIcon } from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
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
    requestPasswordReset,
    completePasswordSetup,
    finishBiometricsOnboarding,
    acceptInvite,
    signOut,
    setBiometricsEnabled,
    unlockWithBiometrics,
  } = useRole();

  const { isDark, colors } = useBaseTheme();

  const [authTab, setAuthTab] = useState<"password" | "otp">("password");
  const [forgotMode, setForgotMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [inviteCodeInput, setInviteCodeInput] = useState<string | null>(null);
  const inviteCode = inviteCodeInput ?? pendingInviteCode ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isLocked) {
      void unlockWithBiometrics();
    }
  }, [isLocked, unlockWithBiometrics]);

  const iconBoxStyle = [
    styles.iconBox,
    {
      backgroundColor: colors.tags.info.bg,
      borderColor: colors.tags.info.border,
    },
  ];

  // 1. BIOMETRIC LOCK OVERLAY
  if (isLocked) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.lockContainer}>
          <Card variant="filled" style={styles.lockCard}>
            <VStack space="md" style={styles.alignCenter}>
              <View style={iconBoxStyle}>
                <BriefcaseIcon size={28} color={colors.tags.info.text} />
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
              <Button
                size="sm"
                variant="link"
                action="negative"
                onPress={() => void signOut()}
              >
                <ButtonText>Вийти з акаунту</ButtonText>
              </Button>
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
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex1}
        >
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContainer}>
            <VStack space="sm" style={styles.headerSection}>
              <Badge action="info">
                <BadgeText action="info">Крок 1 з 2</BadgeText>
              </Badge>
              <Heading size="2xl" weight="bold" style={styles.textCenter}>
                Створіть пароль для входу
              </Heading>
              <Text size="sm" subtle style={styles.textCenter}>
                Вітаємо, {user?.email}! Встановіть постійний пароль, щоб
                надалі швидко входити у застосунок.
              </Text>
            </VStack>

            <Card variant="filled">
              <VStack space="md">
                <Input
                  label="Новий пароль (мінімум 8 символів)"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="••••••••"
                  secureTextEntry={!showNewPassword}
                  autoCapitalize="none"
                  rightElement={
                    <TouchableOpacity
                      onPress={() => setShowNewPassword((prev) => !prev)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={
                        showNewPassword ? "Сховати пароль" : "Показати пароль"
                      }
                    >
                      {showNewPassword ? (
                        <EyeOffIcon size={18} color={colors.textTertiary} />
                      ) : (
                        <EyeIcon size={18} color={colors.textTertiary} />
                      )}
                    </TouchableOpacity>
                  }
                />

                <Input
                  label="Підтвердіть пароль"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="••••••••"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  rightElement={
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={
                        showConfirmPassword ? "Сховати пароль" : "Показати пароль"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOffIcon size={18} color={colors.textTertiary} />
                      ) : (
                        <EyeIcon size={18} color={colors.textTertiary} />
                      )}
                    </TouchableOpacity>
                  }
                />

                {errorMsg && <Callout tone="error">{errorMsg}</Callout>}

                <Button
                  size="lg"
                  action="primary"
                  isLoading={submitting}
                  onPress={() => void handleCreatePassword()}
                >
                  <ButtonText>Зберегти пароль та продовжити</ButtonText>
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
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.lockContainer}>
          <Card variant="filled" style={styles.lockCard}>
            <VStack space="md" style={styles.alignCenter}>
              <Badge action="success">
                <BadgeText action="success">Крок 2 з 2</BadgeText>
              </Badge>
              <View style={iconBoxStyle}>
                <BriefcaseIcon size={28} color={colors.tags.info.text} />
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
                  isLoading={submitting}
                  onPress={() => void handleEnableBiometrics()}
                >
                  <ButtonText>Підключити біометрію</ButtonText>
                </Button>
              )}

              <Button
                size="lg"
                variant="outline"
                action="default"
                style={styles.fullWidth}
                isDisabled={submitting}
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

  const handleRequestPasswordReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setErrorMsg("Введіть коректну адресу електронної пошти.");
      return;
    }
    setSubmitting(true);
    const res = await requestPasswordReset(trimmed);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setInfoMsg(
        res.message ??
          "Якщо акаунт із цією поштою існує, ми надіслали посилання для відновлення пароля."
      );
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

  // 4. FALLBACK INVITE SCREEN
  if (needsInvite) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex1}
        >
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContainer}>
            <VStack space="sm" style={styles.headerSection}>
              <Heading size="2xl" weight="bold" style={styles.textCenter}>
                Підключення до кабінету
              </Heading>
              <Text size="sm" subtle style={styles.textCenter}>
                Ви увійшли як {user?.email}, але до вашого акаунту ще не
                прив&apos;язано робочий простір. Введіть код запрошення.
              </Text>
            </VStack>

            <Card variant="filled">
              <VStack space="md">
                <Input
                  label="Код запрошення"
                  value={inviteCode}
                  onChangeText={setInviteCodeInput}
                  placeholder="ML-XXXX-XXXX"
                  autoCapitalize="characters"
                  autoCorrect={false}
                />

                {errorMsg && <Callout tone="error">{errorMsg}</Callout>}

                <Button
                  size="lg"
                  action="primary"
                  isLoading={submitting}
                  onPress={() => void handleAcceptInvite()}
                >
                  <ButtonText>Прийняти запрошення</ButtonText>
                </Button>

                <Button
                  size="sm"
                  variant="link"
                  action="negative"
                  onPress={() => void signOut()}
                >
                  <ButtonText>Вийти та змінити акаунт</ButtonText>
                </Button>
              </VStack>
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // 5. MAIN AUTH SCREEN
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex1}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContainer}>
          <VStack space="sm" style={styles.headerSection}>
            <View style={iconBoxStyle}>
              <BriefcaseIcon size={28} color={colors.tags.info.text} />
            </View>
            <Heading size="3xl" weight="bold" style={styles.textCenter}>
              Мій адвокат
            </Heading>
            <Text size="sm" subtle style={styles.textCenter}>
              Захищений кабінет взаємодії адвоката та довірителя
            </Text>
          </VStack>

          {!isSupabaseConfigured && (
            <Callout
              tone="yellow"
              title="Supabase ще не підключено (.env.local не знайдено)"
              style={styles.warnCallout}
            >
              Додайте EXPO_PUBLIC_SUPABASE_URL та
              EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY у .env.local.
            </Callout>
          )}

          {isSupabaseConfigured && forgotMode && (
            <VStack space="md" style={styles.authForm}>
              <VStack space="xs">
                <Heading size="lg" weight="semibold">
                  Відновлення пароля
                </Heading>
                <Text size="sm" subtle>
                  Введіть електронну пошту — ми надішлемо одноразове посилання на
                  сторінку встановлення нового пароля.
                </Text>
              </VStack>

              <Input
                label="Електронна пошта"
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              {infoMsg && <Callout tone="info">{infoMsg}</Callout>}
              {errorMsg && <Callout tone="error">{errorMsg}</Callout>}

              <Button
                size="lg"
                action="primary"
                isLoading={submitting}
                onPress={() => void handleRequestPasswordReset()}
              >
                <ButtonIcon as={MailIcon} size={16} />
                <ButtonText>Надіслати посилання</ButtonText>
              </Button>

              <TouchableOpacity
                onPress={() => {
                  setForgotMode(false);
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                style={styles.centerBtn}
              >
                <Text
                  size="xs"
                  weight="semibold"
                  style={{ color: colors.accent }}
                >
                  Повернутися до входу
                </Text>
              </TouchableOpacity>
            </VStack>
          )}

          {isSupabaseConfigured && !forgotMode && (
            <VStack space="md" style={styles.authForm}>
              <SegmentedControl
                value={authTab}
                onChange={(next) => {
                  setAuthTab(next);
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                options={[
                  { value: "password", label: "Email та пароль" },
                  { value: "otp", label: "Увійти за OTP" },
                ]}
              />

              <Input
                label="Електронна пошта"
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              {authTab === "password" && (
                <>
                  <Input
                    label="Пароль"
                    value={password}
                    onChangeText={setPassword}
                    placeholder="••••••••"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    rightElement={
                      <TouchableOpacity
                        onPress={() => setShowPassword((prev) => !prev)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showPassword ? "Сховати пароль" : "Показати пароль"
                        }
                      >
                        {showPassword ? (
                          <EyeOffIcon size={18} color={colors.textTertiary} />
                        ) : (
                          <EyeIcon size={18} color={colors.textTertiary} />
                        )}
                      </TouchableOpacity>
                    }
                  />

                  {errorMsg && <Callout tone="error">{errorMsg}</Callout>}

                  <Button
                    size="lg"
                    action="primary"
                    isLoading={submitting}
                    onPress={() => void handlePasswordSignIn()}
                  >
                    <ButtonText>Увійти</ButtonText>
                  </Button>

                  <TouchableOpacity
                    onPress={() => {
                      setForgotMode(true);
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    style={styles.centerBtn}
                  >
                    <Text
                      size="xs"
                      weight="semibold"
                      style={{ color: colors.accent }}
                    >
                      Забули пароль?
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {authTab === "otp" && (
                <>
                  <Input
                    label="6-значний OTP-код із листа"
                    value={otpCode}
                    onChangeText={setOtpCode}
                    placeholder="••••••••"
                    keyboardType="number-pad"
                    maxLength={8}
                    style={styles.otpInput}
                  />

                  {infoMsg && <Callout tone="info">{infoMsg}</Callout>}
                  {errorMsg && <Callout tone="error">{errorMsg}</Callout>}

                  <Button
                    size="lg"
                    action="primary"
                    isLoading={submitting}
                    onPress={() => void handleVerifyOtp()}
                  >
                    <ButtonIcon as={MailIcon} size={16} />
                    <ButtonText>Увійти за OTP</ButtonText>
                  </Button>

                  <TouchableOpacity
                    disabled={resendingOtp}
                    onPress={() => void handleSendOtp()}
                    style={styles.centerBtn}
                  >
                    <Text
                      size="xs"
                      weight="semibold"
                      style={{ color: colors.accent }}
                    >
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
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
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
  authForm: {
    marginBottom: 16,
  },
  warnCallout: {
    marginBottom: 16,
  },
  otpInput: {
    letterSpacing: 8,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
  },
  centerBtn: {
    alignItems: "center",
    paddingVertical: 6,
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
    paddingVertical: 16,
  },
});
