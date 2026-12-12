import {
  Button,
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
import { useRole } from "@/context/role-context";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
} from "react-native";

export function AcceptInviteScreen() {
  const { user, pendingInviteCode, acceptInvite, signOut } = useRole();
  const { isDark, colors } = useBaseTheme();

  const [inviteCodeInput, setInviteCodeInput] = useState<string | null>(null);
  const inviteCode = inviteCodeInput ?? pendingInviteCode ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAcceptInvite = async () => {
    setErrorMsg(null);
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

              <PrimaryButton
                size="lg"
                isLoading={submitting}
                onPress={() => void handleAcceptInvite()}
              >
                <ButtonText>Прийняти запрошення</ButtonText>
              </PrimaryButton>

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
