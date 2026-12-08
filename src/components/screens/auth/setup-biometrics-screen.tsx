import {
  Badge,
  BadgeText,
  ButtonText,
  Card,
  Heading,
  PrimaryButton,
  SecondaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { BriefcaseIcon } from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { SafeAreaView, StyleSheet, View } from "react-native";

export function SetupBiometricsScreen() {
  const {
    biometricsAvailable,
    setBiometricsEnabled,
    finishBiometricsOnboarding,
  } = useRole();
  const { isDark, colors } = useBaseTheme();
  const [submitting, setSubmitting] = useState(false);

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
            <Heading size="xl" weight="bold" style={styles.textCenter}>
              Підключити біометрію?
            </Heading>
            <Text size="sm" subtle style={styles.textCenter}>
              {biometricsAvailable
                ? "Використовуйте FaceID або TouchID, щоб не вводити пароль при кожному вході в застосунок."
                : "Біометрія недоступна на цьому пристрої, ви можете перейти одразу до кабінету."}
            </Text>

            {biometricsAvailable && (
              <PrimaryButton
                size="lg"
                style={styles.fullWidth}
                isLoading={submitting}
                onPress={() => void handleEnableBiometrics()}
              >
                <ButtonText>Підключити біометрію</ButtonText>
              </PrimaryButton>
            )}

            <SecondaryButton
              size="lg"
              style={styles.fullWidth}
              isDisabled={submitting}
              onPress={finishBiometricsOnboarding}
            >
              <ButtonText>
                {biometricsAvailable ? "Пропустити" : "Перейти до кабінету"}
              </ButtonText>
            </SecondaryButton>
          </VStack>
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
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
  alignCenter: {
    alignItems: "center",
  },
  textCenter: {
    textAlign: "center",
  },
  fullWidth: {
    width: "100%",
  },
});
