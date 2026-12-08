import {
  Button,
  ButtonText,
  Card,
  Heading,
  PrimaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { BriefcaseIcon } from "@/components/ui/icons";
import { useRole } from "@/context/role-context";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { SafeAreaView, StyleSheet, View } from "react-native";

export function BiometricLockScreen() {
  const { unlockWithBiometrics, signOut } = useRole();
  const { isDark, colors } = useBaseTheme();

  useEffect(() => {
    void unlockWithBiometrics();
  }, [unlockWithBiometrics]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.lockContainer}>
        <Card variant="filled" style={styles.lockCard}>
          <VStack space="md" style={styles.alignCenter}>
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
              Мій адвокат
            </Heading>
            <Text size="sm" subtle style={styles.textCenter}>
              Підтвердіть особу за допомогою біометрії для доступу до кабінету.
            </Text>
            <PrimaryButton
              size="lg"
              style={styles.fullWidth}
              onPress={() => void unlockWithBiometrics()}
            >
              <ButtonText>Розблокувати</ButtonText>
            </PrimaryButton>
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
