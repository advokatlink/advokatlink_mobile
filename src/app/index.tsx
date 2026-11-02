import React, { useRef, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Card,
  Badge,
  BadgeText,
  Button,
  ButtonText,
  useGluestack,
} from "@/components/ui";
import { useRole } from "@/context/role-context";
import { useAppData } from "@/context/app-data-context";
import { AppTabKey, BottomTabBar } from "@/components/tab-bar";
import { AppHeader } from "@/components/app-header";
import { TimelineScreen } from "@/components/screens/timeline-screen";
import { MessagesScreen } from "@/components/screens/messages-screen";
import { CasesScreen, CaseNavState } from "@/components/screens/cases-screen";
import { InvoicesScreen } from "@/components/screens/invoices-screen";
import { ServicesScreen } from "@/components/screens/services-screen";
import { AccountSettingsScreen } from "@/components/screens/account-settings-screen";
import { BriefcaseIcon, UserIcon } from "@/components/ui/icons";

export default function AppMainScreen() {
  const { role, selectRole, resetRole } = useRole();
  const { clients } = useAppData();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Active bottom tab
  const [activeTab, setActiveTab] = useState<AppTabKey>("timeline");
  const [selectedCaseIdFromTimeline, setSelectedCaseIdFromTimeline] = useState<
    string | null
  >(null);

  // Modal/Screen overlay: Account settings
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);

  // Sub-navigation state for messages (Lawyer chat with specific client)
  const [activeChatClientId, setActiveChatClientId] = useState<string | null>(null);

  // Sub-navigation state for cases
  const [caseNav, setCaseNav] = useState<CaseNavState>({
    caseTitle: null,
    caseNumber: null,
    subScreen: null,
  });
  const caseNavBackRef = useRef<(() => boolean) | null>(null);

  // Dynamic colors for theme
  const bgScreen = isDark ? "#0F172A" : "#F8FAFC";
  const taglineBg = isDark ? "#1E293B" : "#EEF2F6";
  const taglineColor = isDark ? "#94A3B8" : "#475569";

  // Calculate unread count for badge
  const unreadCount = clients.reduce((acc, c) => acc + c.unreadCount, 0);

  // Handle switching tabs
  const handleTabChange = (newTab: AppTabKey) => {
    setIsAccountSettingsOpen(false);
    setActiveTab(newTab);
  };

  // If role is selected (Lawyer or Client), show the 5-tab application view
  if (role) {
    // Determine Header properties: Title, showBack, onBack
    let headerTitle = "Мій адвокат";
    let showBack = false;
    let onBackAction: (() => void) | undefined = undefined;

    if (isAccountSettingsOpen) {
      headerTitle = "Налаштування";
      showBack = true;
      onBackAction = () => setIsAccountSettingsOpen(false);
    } else if (activeTab === "timeline") {
      headerTitle = "Мій Адвокат";
    } else if (activeTab === "messages") {
      if (activeChatClientId) {
        if (role === "client") {
          headerTitle = "Адвокат";
        } else {
          const client = clients.find((c) => c.id === activeChatClientId);
          headerTitle = client ? client.name : "Чат";
        }
        showBack = true;
        onBackAction = () => setActiveChatClientId(null);
      } else {
        headerTitle = "Повідомлення";
      }
    } else if (activeTab === "cases") {
      if (caseNav.subScreen) {
        const subTitles: Record<string, string> = {
          docs: "Документи",
          hearings: "Засідання",
          invoices: "Рахунки",
          tasks: "Задачі",
        };
        headerTitle = subTitles[caseNav.subScreen] ?? "Справа";
        showBack = true;
        onBackAction = () => {
          if (caseNavBackRef.current) {
            caseNavBackRef.current();
          }
        };
      } else if (caseNav.caseTitle) {
        headerTitle = caseNav.caseNumber ? `Справа № ${caseNav.caseNumber}` : "Справа";
        showBack = true;
        onBackAction = () => {
          if (caseNavBackRef.current) {
            caseNavBackRef.current();
          }
        };
      } else {
        headerTitle = role === "lawyer" ? "Справи" : "Мої справи";
      }
    } else if (activeTab === "invoices") {
      headerTitle = "Рахунки";
    } else if (activeTab === "services") {
      headerTitle = "Послуги";
    }

    return (
      <View style={[styles.mainContainer, { backgroundColor: bgScreen }]}>
        <StatusBar style={isDark ? "light" : "dark"} />

        {/* Global Native-style Status/Header bar extending to top */}
        <AppHeader
          title={headerTitle}
          showBack={showBack}
          onBack={onBackAction}
          showProfile={!isAccountSettingsOpen}
          onProfilePress={() => setIsAccountSettingsOpen(true)}
        />

        {/* Main content or Account settings screen */}
        <View style={styles.tabContentContainer}>
          {isAccountSettingsOpen ? (
            <AccountSettingsScreen
              onBack={() => setIsAccountSettingsOpen(false)}
              onSwitchRole={() => {
                setIsAccountSettingsOpen(false);
                resetRole();
              }}
            />
          ) : (
            <>
              {activeTab === "timeline" && (
                <TimelineScreen
                  onNavigate={(tab, contextData) => {
                    if (contextData?.caseId) {
                      setSelectedCaseIdFromTimeline(contextData.caseId);
                    }
                    setActiveTab(tab);
                  }}
                />
              )}
              {activeTab === "messages" && (
                <MessagesScreen
                  activeClientId={activeChatClientId}
                  onSelectClient={setActiveChatClientId}
                />
              )}
              {activeTab === "cases" && (
                <CasesScreen
                  onOpenChat={() => setActiveTab("messages")}
                  initialSelectedCaseId={selectedCaseIdFromTimeline}
                  onCaseNavChange={setCaseNav}
                  activeCaseNavRef={caseNavBackRef}
                />
              )}
              {activeTab === "invoices" && <InvoicesScreen />}
              {activeTab === "services" && (
                <ServicesScreen
                  onOpenChatWithService={() => setActiveTab("messages")}
                />
              )}
            </>
          )}
        </View>

        {/* Bottom Tab Bar with 5 tabs extending to bottom */}
        <BottomTabBar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          unreadCount={role === "lawyer" ? unreadCount : 0}
        />
      </View>
    );
  }

  // FIRST SCREEN: ROLE SELECTION (Адвокат та Клієнт)
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bgScreen }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header section without workspace badge */}
        <VStack space="sm" style={styles.headerSection}>
          <Heading size="3xl" weight="extrabold" style={styles.textCenter}>
            Мій адвокат
          </Heading>

          <Text size="md" subtle style={styles.textCenter}>
            Особистий кабінет клієнта та робочий простір адвоката
          </Text>

          <Box style={[styles.taglineBox, { backgroundColor: taglineBg }]}>
            <Text
              size="xs"
              weight="medium"
              style={[styles.taglineText, { color: taglineColor }]}
            >
              Тимчасовий екран вибору ролі для тестування функціоналу додатку
            </Text>
          </Box>
        </VStack>

        {/* Action Cards: Адвокат та Клієнт */}
        <VStack space="lg" style={styles.cardsSection}>
          {/* Card 1: Адвокат */}
          <Card variant="elevated" style={styles.lawyerCardBorder}>
            <VStack space="md">
              <HStack style={styles.justifyBetween}>
                <HStack space="sm">
                  <BriefcaseIcon size={22} color="#1D4ED8" />
                  <VStack space="2xs">
                    <Heading size="lg" weight="bold">
                      Адвокат
                    </Heading>
                    <Text size="xs" subtle>
                      Робоче місце адвоката
                    </Text>
                  </VStack>
                </HStack>
                <Badge action="info">
                  <BadgeText action="info">Керування</BadgeText>
                </Badge>
              </HStack>

              <Text size="sm" subtle>
                Таймлайн дій, реєстр справ, засідання, документи Drive, чати з
                клієнтами, модерація завдань, каталог послуг та виставлення
                рахунків.
              </Text>

              <Button
                size="lg"
                action="primary"
                variant="solid"
                onPress={() => selectRole("lawyer")}
              >
                <ButtonText>Увійти як Адвокат</ButtonText>
              </Button>
            </VStack>
          </Card>

          {/* Card 2: Клієнт */}
          <Card variant="elevated" style={styles.clientCardBorder}>
            <VStack space="md">
              <HStack style={styles.justifyBetween}>
                <HStack space="sm">
                  <UserIcon size={22} color="#0F766E" />
                  <VStack space="2xs">
                    <Heading size="lg" weight="bold">
                      Клієнт
                    </Heading>
                    <Text size="xs" subtle>
                      Особистий кабінет довірителя
                    </Text>
                  </VStack>
                </HStack>
                <Badge action="success">
                  <BadgeText action="success">Кабінет</BadgeText>
                </Badge>
              </HStack>

              <Text size="sm" subtle>
                Історія справ на таймлайні, засідання, доступ до матеріалів
                Google Drive, прямий чат з адвокатом, пропозиція завдань та
                онлайн-оплата рахунків.
              </Text>

              <Button
                size="lg"
                action="secondary"
                variant="solid"
                onPress={() => selectRole("client")}
              >
                <ButtonText>Увійти як Клієнт</ButtonText>
              </Button>
            </VStack>
          </Card>
        </VStack>

        {/* Footer info note */}
        <Box style={styles.footerNote}>
          <Text size="xs" subtle style={styles.textCenter}>
            У релізній версії застосунок автоматично визначатиме роль
            користувача після авторизації через базу даних (розділ 1.3 ТЗ).
          </Text>
        </Box>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  subBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 0,
  },
  switchButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  tabContentContainer: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 36,
    paddingBottom: 40,
    maxWidth: 540,
    alignSelf: "center",
    width: "100%",
  },
  headerSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  textCenter: {
    textAlign: "center",
  },
  taglineBox: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 12,
  },
  taglineText: {
    textAlign: "center",
  },
  cardsSection: {
    gap: 20,
  },
  lawyerCardBorder: {
    borderLeftWidth: 4,
    borderLeftColor: "#1D4ED8",
  },
  clientCardBorder: {
    borderLeftWidth: 4,
    borderLeftColor: "#0F766E",
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  footerNote: {
    marginTop: 32,
    paddingHorizontal: 16,
  },
});
