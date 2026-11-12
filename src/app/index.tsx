import { AppHeader, HeaderLeftAction, HeaderRightAction } from "@/components/app-header";
import { AccountSettingsScreen } from "@/components/screens/account-settings-screen";
import { CaseNavState, CasesScreen } from "@/components/screens/cases-screen";
import {
  ClientNavState,
  ClientsScreen,
} from "@/components/screens/clients-screen";
import { InvoicesScreen } from "@/components/screens/invoices-screen";
import { MessagesScreen } from "@/components/screens/messages-screen";
import {
  ServicesNavState,
  ServicesScreen,
} from "@/components/screens/services-screen";
import { TasksNavState, TasksScreen } from "@/components/screens/tasks-screen";
import { TimelineScreen } from "@/components/screens/timeline-screen";
import { AppTabKey, BottomTabBar } from "@/components/tab-bar";
import {
  Box,
  Button,
  ButtonText,
  Card,
  HStack,
  Heading,
  Text,
  VStack,
  useGluestack,
} from "@/components/ui";
import { BriefcaseIcon, UserIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, View } from "react-native";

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
  const accountEditRef = useRef<(() => void) | null>(null);

  // Sub-navigation state for messages (Lawyer chat with specific client)
  const [activeChatClientId, setActiveChatClientId] = useState<string | null>(
    null
  );
  // Track where chat was opened from so Back returns to the exact place
  const [chatReturnContext, setChatReturnContext] = useState<
    | { from: "cases"; caseId: string }
    | { from: "clients"; clientId: string }
    | null
  >(null);

  // Selected client ID to restore when returning from chat to client details
  const [selectedClientIdForClientsTab, setSelectedClientIdForClientsTab] =
    useState<string | null>(null);

  // Sub-navigation state for cases
  const [caseNav, setCaseNav] = useState<CaseNavState>({
    caseId: null,
    caseTitle: null,
    caseNumber: null,
    subScreen: null,
    detailType: null,
    formTitle: null,
  });
  const caseNavBackRef = useRef<(() => boolean) | null>(null);
  const caseHeaderActionRef = useRef<(() => void) | null>(null);

  // Sub-navigation state for clients
  const [clientNav, setClientNav] = useState<ClientNavState>({
    clientName: null,
    isCreating: false,
  });
  const clientNavBackRef = useRef<(() => boolean) | null>(null);
  const clientMoreActionRef = useRef<(() => void) | null>(null);
  const clientAddActionRef = useRef<(() => void) | null>(null);

  // Sub-navigation state & refs for tasks
  const [tasksNav, setTasksNav] = useState<TasksNavState>({
    mode: "list",
    taskTitle: null,
  });
  const tasksNavBackRef = useRef<(() => boolean) | null>(null);
  const tasksHeaderActionRef = useRef<(() => void) | null>(null);

  // Sub-navigation state & refs for services
  const [servicesNav, setServicesNav] = useState<ServicesNavState>({
    mode: "list",
    serviceTitle: null,
  });
  const servicesNavBackRef = useRef<(() => boolean) | null>(null);
  const servicesHeaderActionRef = useRef<(() => void) | null>(null);

  // Dynamic colors for theme
  const bgScreen = isDark ? "#0F172A" : "#F8FAFC";
  const taglineBg = isDark ? "#1E293B" : "#EEF2F6";
  const taglineColor = isDark ? "#94A3B8" : "#475569";

  // Calculate unread count for badge
  const unreadCount = clients.reduce((acc, c) => acc + c.unreadCount, 0);

  // Handle switching tabs
  const handleTabChange = (newTab: AppTabKey) => {
    setIsAccountSettingsOpen(false);
    setClientNav({ clientName: null });
    setSelectedClientIdForClientsTab(null);
    setChatReturnContext(null);
    if (newTab !== "cases") {
      setSelectedCaseIdFromTimeline(null);
      setCaseNav({
        caseId: null,
        caseTitle: null,
        caseNumber: null,
        subScreen: null,
        detailType: null,
        formTitle: null,
      });
    }
    if (newTab !== "tasks") {
      setTasksNav({ mode: "list", taskTitle: null });
    }
    if (newTab !== "services") {
      setServicesNav({ mode: "list", serviceTitle: null });
    }
    setActiveTab(newTab);
  };

  // If role is selected (Lawyer or Client), show the 5-tab application view
  if (role) {
    // Determine Header properties: Title, showBack, onBack, rightAction, onRightPress
    let headerTitle = "Мій адвокат";
    let showBack = false;
    let onBackAction: (() => void) | undefined = undefined;
    let leftAction: HeaderLeftAction = "none";
    let onLeftPress: (() => void) | undefined = undefined;
    let rightAction: HeaderRightAction = "none";
    let onRightPress: (() => void) | undefined = undefined;

    if (isAccountSettingsOpen) {
      headerTitle = "Аккаунт";
      showBack = true;
      onBackAction = () => setIsAccountSettingsOpen(false);
      rightAction = "edit";
      onRightPress = () => accountEditRef.current?.();
    } else if (activeTab === "timeline") {
      headerTitle = "Мій Адвокат";
      rightAction = "profile";
      onRightPress = () => setIsAccountSettingsOpen(true);
    } else if (activeTab === "messages") {
      if (activeChatClientId) {
        if (role === "client") {
          headerTitle = "Адвокат";
        } else {
          const client = clients.find((c) => c.id === activeChatClientId);
          headerTitle = client ? client.name : "Чат";
        }
        showBack = true;
        onBackAction = () => {
          if (chatReturnContext?.from === "cases") {
            const targetCaseId = chatReturnContext.caseId;
            setActiveChatClientId(null);
            setChatReturnContext(null);
            setSelectedCaseIdFromTimeline(targetCaseId);
            setActiveTab("cases");
          } else if (chatReturnContext?.from === "clients") {
            const targetClientId = chatReturnContext.clientId;
            setActiveChatClientId(null);
            setChatReturnContext(null);
            setSelectedClientIdForClientsTab(targetClientId);
            setActiveTab("clients");
          } else {
            setActiveChatClientId(null);
          }
        };
      } else {
        headerTitle = "Повідомлення";
      }
      rightAction = "none";
    } else if (activeTab === "cases") {
      if (caseNav.formTitle) {
        headerTitle = caseNav.formTitle;
        showBack = true;
        onBackAction = () => {
          caseNavBackRef.current?.();
        };
        rightAction = "none";
      } else if (caseNav.subScreen) {
        const subTitles: Record<string, string> = {
          docs: "Документи",
          hearings:
            caseNav.detailType === "hearing" ? "Деталі засідання" : "Засідання",
          invoices:
            caseNav.detailType === "invoice" ? "Деталі рахунку" : "Рахунки",
          tasks: caseNav.detailType === "task" ? "Деталі задачі" : "Задачі",
        };
        headerTitle = subTitles[caseNav.subScreen] ?? "Справа";
        showBack = true;
        onBackAction = () => {
          if (caseNavBackRef.current) {
            caseNavBackRef.current();
          }
        };

        if (caseNav.subScreen === "hearings") {
          if (caseNav.detailType === "hearing") {
            rightAction = "none";
          } else {
            rightAction = "add";
            onRightPress = () => caseHeaderActionRef.current?.();
          }
        } else if (caseNav.subScreen === "invoices") {
          if (caseNav.detailType === "invoice") {
            rightAction = "edit";
            onRightPress = () => caseHeaderActionRef.current?.();
          } else {
            rightAction = "add";
            onRightPress = () => caseHeaderActionRef.current?.();
          }
        } else if (caseNav.subScreen === "tasks") {
          if (caseNav.detailType === "task") {
            rightAction = "edit";
            onRightPress = () => caseHeaderActionRef.current?.();
          } else {
            rightAction = "add";
            onRightPress = () => caseHeaderActionRef.current?.();
          }
        } else {
          rightAction = "none";
        }
      } else if (caseNav.caseTitle) {
        headerTitle = caseNav.caseNumber
          ? `Справа № ${caseNav.caseNumber}`
          : "Справа";
        showBack = true;
        onBackAction = () => {
          setSelectedCaseIdFromTimeline(null);
          if (caseNavBackRef.current) {
            caseNavBackRef.current();
          }
        };
        rightAction = "edit";
        onRightPress = () => caseHeaderActionRef.current?.();
      } else {
        headerTitle = role === "lawyer" ? "Справи" : "Мої справи";
        rightAction = "add";
        onRightPress = () => caseHeaderActionRef.current?.();
      }
    } else if (activeTab === "clients") {
      if (clientNav.isCreating) {
        headerTitle = "Новий клієнт";
        showBack = true;
        onBackAction = () => {
          clientNavBackRef.current?.();
        };
        rightAction = "none";
      } else if (clientNav.clientName) {
        headerTitle = clientNav.clientName;
        showBack = true;
        onBackAction = () => {
          setSelectedClientIdForClientsTab(null);
          if (clientNavBackRef.current) {
            clientNavBackRef.current();
          }
        };
        rightAction = "more";
        onRightPress = () => clientMoreActionRef.current?.();
      } else {
        headerTitle = "Клієнти";
        rightAction = "add";
        onRightPress = () => clientAddActionRef.current?.();
      }
    } else if (activeTab === "tasks") {
      if (tasksNav.mode === "create") {
        headerTitle =
          role === "lawyer" ? "Нове завдання" : "Запропонувати завдання";
        showBack = true;
        onBackAction = () => {
          tasksNavBackRef.current?.();
        };
        rightAction = "none";
      } else if (tasksNav.mode === "edit") {
        headerTitle = "Редагувати задачу";
        showBack = true;
        onBackAction = () => {
          tasksNavBackRef.current?.();
        };
        rightAction = "none";
      } else if (tasksNav.mode === "detail") {
        headerTitle = "Деталі задачі";
        showBack = true;
        onBackAction = () => {
          tasksNavBackRef.current?.();
        };
        rightAction = "edit";
        onRightPress = () => tasksHeaderActionRef.current?.();
      } else {
        headerTitle = "Завдання";
        rightAction = "add";
        onRightPress = () => tasksHeaderActionRef.current?.();
      }
    } else if (activeTab === "invoices") {
      headerTitle = "Рахунки";
      rightAction = "none";
    } else if (activeTab === "services") {
      if (servicesNav.mode === "create") {
        headerTitle = "Нова послуга";
        showBack = true;
        onBackAction = () => {
          servicesNavBackRef.current?.();
        };
        rightAction = "none";
      } else if (servicesNav.mode === "edit") {
        headerTitle = "Редагувати послугу";
        showBack = true;
        onBackAction = () => {
          servicesNavBackRef.current?.();
        };
        rightAction = "none";
      } else if (servicesNav.mode === "detail") {
        headerTitle = "Деталі послуги";
        showBack = true;
        onBackAction = () => {
          servicesNavBackRef.current?.();
        };
        rightAction = "edit";
        onRightPress = () => servicesHeaderActionRef.current?.();
      } else {
        headerTitle = "Послуги";
        rightAction = "add";
        onRightPress = () => servicesHeaderActionRef.current?.();
      }
    }

    return (
      <View style={[styles.mainContainer, { backgroundColor: bgScreen }]}>
        <StatusBar style={isDark ? "light" : "dark"} />

        {/* Global Native-style Status/Header bar extending to top */}
        <AppHeader
          title={headerTitle}
          showBack={showBack}
          onBack={onBackAction}
          leftAction={leftAction}
          onLeftPress={onLeftPress}
          rightAction={rightAction}
          onRightPress={onRightPress}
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
              editTriggerRef={accountEditRef}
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
                  onOpenChat={(clientId, caseId) => {
                    setActiveChatClientId(clientId);
                    setChatReturnContext({ from: "cases", caseId });
                    setSelectedCaseIdFromTimeline(caseId);
                    setActiveTab("messages");
                  }}
                  initialSelectedCaseId={selectedCaseIdFromTimeline}
                  onCaseNavChange={setCaseNav}
                  activeCaseNavRef={caseNavBackRef}
                  headerActionRef={caseHeaderActionRef}
                />
              )}
              {activeTab === "clients" && (
                <ClientsScreen
                  initialSelectedClientId={selectedClientIdForClientsTab}
                  onOpenChatWithClient={(clientId) => {
                    setActiveChatClientId(clientId);
                    setChatReturnContext({ from: "clients", clientId });
                    setSelectedClientIdForClientsTab(clientId);
                    setActiveTab("messages");
                  }}
                  onOpenCaseDetail={(caseId) => {
                    setSelectedCaseIdFromTimeline(caseId);
                    setActiveTab("cases");
                  }}
                  onClientNavChange={setClientNav}
                  activeClientNavRef={clientNavBackRef}
                  moreTriggerRef={clientMoreActionRef}
                  addTriggerRef={clientAddActionRef}
                />
              )}
              {activeTab === "tasks" && (
                <TasksScreen
                  onOpenCaseDetail={(caseId) => {
                    setSelectedCaseIdFromTimeline(caseId);
                    setActiveTab("cases");
                  }}
                  onTasksNavChange={setTasksNav}
                  activeTasksNavRef={tasksNavBackRef}
                  headerActionRef={tasksHeaderActionRef}
                />
              )}
              {activeTab === "invoices" && <InvoicesScreen />}
              {activeTab === "services" && (
                <ServicesScreen
                  onOpenChatWithService={() => {
                    setActiveChatClientId("client-kovalenko");
                    setActiveTab("messages");
                  }}
                  onServicesNavChange={setServicesNav}
                  activeServicesNavRef={servicesNavBackRef}
                  headerActionRef={servicesHeaderActionRef}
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
          role={role}
        />
      </View>
    );
  }

  // FIRST SCREEN: ROLE SELECTION (Адвокат та Клієнт)
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bgScreen }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header section with DEV version badge */}
        <VStack space="sm" style={styles.headerSection}>
          <Box style={styles.devBadgeBox}>
            <Text size="xs" weight="bold" style={styles.devBadgeText}>
              DEV V1.0.2
            </Text>
          </Box>

          <Heading size="3xl" weight="extrabold" style={styles.textCenter}>
            Мій адвокат
          </Heading>

          <Box style={[styles.taglineBox, { backgroundColor: taglineBg }]}>
            <Text
              size="xs"
              weight="medium"
              style={[styles.taglineText, { color: taglineColor }]}
            >
              Тимчасовий екран вибору ролі для тестування. У релізній версії,
              застосунок автоматично визначатиме роль користувача після
              авторизації через базу даних (розділ 1.3 ТЗ).
            </Text>
          </Box>
        </VStack>

        {/* Action Cards: Адвокат та Клієнт */}
        <VStack space="lg" style={styles.cardsSection}>
          {/* Card 1: Адвокат */}
          <Card variant="elevated">
            <VStack space="md">
              <HStack style={styles.justifyBetween}>
                <HStack space="sm">
                  <BriefcaseIcon size={32} color="#1D4ED8" />
                  <VStack space="2xs">
                    <Heading size="lg" weight="bold">
                      Адвокат
                    </Heading>
                    <Text size="xs" subtle>
                      Робоче місце адвоката
                    </Text>
                  </VStack>
                </HStack>
              </HStack>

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
          <Card variant="elevated">
            <VStack space="md">
              <HStack style={styles.justifyBetween}>
                <HStack space="sm">
                  <UserIcon size={32} color="#0F766E" />
                  <VStack space="2xs">
                    <Heading size="lg" weight="bold">
                      Клієнт
                    </Heading>
                    <Text size="xs" subtle>
                      Особистий кабінет довірителя
                    </Text>
                  </VStack>
                </HStack>
              </HStack>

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
        <Box style={styles.footerNote}></Box>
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
  devBadgeBox: {
    backgroundColor: "#EA580C",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 4,
  },
  devBadgeText: {
    color: "#FFFFFF",
    letterSpacing: 0.6,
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
