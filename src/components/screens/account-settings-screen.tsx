import {
  Badge,
  BadgeText,
  Box,
  Card,
  Heading,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import {
  BriefcaseIcon,
  LogoutIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
} from "@/components/ui/icons";
import {
  clientMockUser,
  lawyerMockUser,
  useRole,
} from "@/context/role-context";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

interface AccountSettingsScreenProps {
  onBack: () => void;
  onSwitchRole: () => void;
}

export function AccountSettingsScreen({
  onBack,
  onSwitchRole,
}: AccountSettingsScreenProps) {
  const { role, user, resetRole } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  const currentUser = role === "lawyer" ? lawyerMockUser : clientMockUser;

  const handleLogout = () => {
    resetRole();
  };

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
              {currentUser.name}
            </Heading>
            <Badge action={role === "lawyer" ? "info" : "success"}>
              <BadgeText action={role === "lawyer" ? "info" : "success"}>
                {role === "lawyer" ? "Адвокат" : "Клієнт"}
              </BadgeText>
            </Badge>
          </VStack>
        </VStack>
      </Card>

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
                {currentUser.phone ?? "Не вказано"}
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
                {currentUser.email ?? "Не вказано"}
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
          </VStack>
        </Card>
      </VStack>

      <Box style={styles.footerNote}>
        <Text size="xs" subtle style={styles.textCenter}>
          «Мій адвокат» v1.0.0
        </Text>
      </Box>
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
});
