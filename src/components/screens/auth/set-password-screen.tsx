import {
  Badge,
  BadgeText,
  ButtonText,
  Callout,
  Card,
  Heading,
  Input,
  PrimaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { EyeIcon, EyeOffIcon } from "@/components/ui/icons";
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
} from "react-native";

export function SetPasswordScreen() {
  const { user, completePasswordSetup } = useRole();
  const { isDark, colors } = useBaseTheme();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContainer}
        >
          <VStack space="sm" style={styles.headerSection}>
            <Badge action="info">
              <BadgeText action="info">Крок 1 з 2</BadgeText>
            </Badge>
            <Heading size="2xl" weight="bold" style={styles.textCenter}>
              Створіть пароль для входу
            </Heading>
            <Text size="sm" subtle style={styles.textCenter}>
              Вітаємо, {user?.email}! Встановіть постійний пароль, щоб надалі
              швидко входити у застосунок.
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

              <PrimaryButton
                size="lg"
                isLoading={submitting}
                onPress={() => void handleCreatePassword()}
              >
                <ButtonText>Зберегти пароль та продовжити</ButtonText>
              </PrimaryButton>
            </VStack>
          </Card>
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
  textCenter: {
    textAlign: "center",
  },
});
