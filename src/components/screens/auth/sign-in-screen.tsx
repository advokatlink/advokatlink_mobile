import {
  ButtonIcon,
  ButtonText,
  Callout,
  Heading,
  Input,
  PrimaryButton,
  SegmentedControl,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  BriefcaseIcon,
  EyeIcon,
  EyeOffIcon,
  MailIcon,
} from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

export function SignInScreen() {
  const {
    isSupabaseConfigured,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithPassword,
    requestPasswordReset,
  } = useRole();
  const { isDark, colors } = useBaseTheme();

  const [authTab, setAuthTab] = useState<"password" | "otp">("password");
  const [forgotMode, setForgotMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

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

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex1}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContainer}
        >
          <VStack space="sm" style={styles.headerSection}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: colors.tags.info.bg,
                  borderColor: colors.tags.info.border,
                },
              ]}
            >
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
                  Введіть електронну пошту — ми надішлемо одноразове посилання
                  на сторінку встановлення нового пароля.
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

              <PrimaryButton
                size="lg"
                isLoading={submitting}
                onPress={() => void handleRequestPasswordReset()}
              >
                <ButtonIcon as={MailIcon} size={16} />
                <ButtonText>Надіслати посилання</ButtonText>
              </PrimaryButton>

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

                  <PrimaryButton
                    size="lg"
                    isLoading={submitting}
                    onPress={() => void handlePasswordSignIn()}
                  >
                    <ButtonText>Увійти</ButtonText>
                  </PrimaryButton>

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

                  <PrimaryButton
                    size="lg"
                    isLoading={submitting}
                    onPress={() => void handleVerifyOtp()}
                  >
                    <ButtonIcon as={MailIcon} size={16} />
                    <ButtonText>Увійти за OTP</ButtonText>
                  </PrimaryButton>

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
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  textCenter: {
    textAlign: "center",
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
});
