import {
  AppHeader,
  HeaderLeftAction,
  HeaderRightAction,
} from "@/components/app-header";
import {
  AccountSettingsScreen,
  type SettingsSubScreen,
} from "@/components/screens/account-settings-screen";
import { AuthScreen } from "@/components/screens/auth-screen";
import { CaseNavState, CasesScreen } from "@/components/screens/cases-screen";
import { CaseSectionTab } from "@/components/screens/cases/case-detail-screen";
import {
  ClientNavState,
  ClientsScreen,
} from "@/components/screens/clients-screen";
import { MessagesScreen } from "@/components/screens/messages-screen";
import {
  ServicesNavState,
  ServicesScreen,
} from "@/components/screens/services-screen";
import { TasksNavState, TasksScreen } from "@/components/screens/tasks-screen";
import { TimelineScreen } from "@/components/screens/timeline-screen";
import { AppTabKey, BottomTabBar } from "@/components/tab-bar";
import { ScreenTransition, useBaseTheme } from "@/components/ui";
import { APP_NAME } from "@/constants/app";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { useBankTemplates } from "@/lib/bank-templates";
import { exportHearingsToDeviceCalendar } from "@/utils/calendar";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StyleSheet,
  View,
} from "react-native";

function pluralizeUk(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(count);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return `${count} ${one}`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} ${few}`;
  }
  return `${count} ${many}`;
}

export default function AppMainScreen() {
  const {
    role,
    user,
    lawyerProfile,
    isLoading,
    needsInvite,
    onboardingStep,
    isLocked,
    resetRole,
  } = useRole();
  const {
    clients,
    blockedClients,
    cases,
    archivedCases,
    standaloneTasks,
    invoices,
    services,
  } = useAppData();
  const { templates: bankTemplates } = useBankTemplates();
  const { isDark, colors } = useBaseTheme();

  // Active bottom tab
  const [activeTab, setActiveTab] = useState<AppTabKey>("timeline");
  const [selectedCaseIdFromTimeline, setSelectedCaseIdFromTimeline] = useState<
    string | null
  >(null);
  const [
    selectedCaseSubScreenFromTimeline,
    setSelectedCaseSubScreenFromTimeline,
  ] = useState<CaseSectionTab | null>(null);
  const [selectedInvoiceIdFromTimeline, setSelectedInvoiceIdFromTimeline] =
    useState<string | null>(null);
  const [selectedHearingIdFromTimeline, setSelectedHearingIdFromTimeline] =
    useState<string | null>(null);
  const [selectedTaskIdFromTimeline, setSelectedTaskIdFromTimeline] = useState<
    string | null
  >(null);

  // Modal/Screen overlay: Account settings
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [accountSubScreen, setAccountSubScreen] =
    useState<SettingsSubScreen>(null);
  const accountEditRef = useRef<(() => void) | null>(null);

  // Sub-navigation state for messages (Lawyer chat with specific client)
  const [activeChatClientId, setActiveChatClientId] = useState<string | null>(
    null,
  );
  // Track which main tab opened the Chats contacts list so Back returns there
  const [chatListReturnTab, setChatListReturnTab] =
    useState<AppTabKey>("timeline");
  // Track where chat was opened from so Back returns to the exact place
  const [chatReturnContext, setChatReturnContext] = useState<
    | { from: "cases"; caseId: string; subScreen?: CaseSectionTab | null }
    | { from: "clients"; clientId: string }
    | null
  >(null);

  // Selected client ID to restore when returning from chat to client details
  const [selectedClientIdForClientsTab, setSelectedClientIdForClientsTab] =
    useState<string | null>(null);
  // Track if client detail was opened from a case so Back returns to that case
  const [clientReturnContext, setClientReturnContext] = useState<{
    from: "cases";
    caseId: string;
  } | null>(null);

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

  // Dynamic colors for Base theme
  const bgScreen = colors.bg;

  // Calculate unread count for badge (both lawyer and client roles)
  const unreadCount =
    role === "client"
      ? (clients.find((c) => c.id === (user?.id ?? clients[0]?.id))
          ?.unreadCount ?? 0)
      : clients.reduce((acc, c) => acc + c.unreadCount, 0);

  const handleOpenChatsList = () => {
    if (activeTab !== "messages") {
      setChatListReturnTab(activeTab);
    }
    setChatReturnContext(null);
    setActiveChatClientId(null);
    setActiveTab("messages");
  };

  // Handle switching tabs
  const handleTabChange = (newTab: AppTabKey) => {
    setIsAccountSettingsOpen(false);
    setAccountSubScreen(null);
    setClientNav({ clientName: null });
    setSelectedClientIdForClientsTab(null);
    setClientReturnContext(null);
    setChatReturnContext(null);
    if (newTab !== "cases") {
      setSelectedCaseIdFromTimeline(null);
      setSelectedCaseSubScreenFromTimeline(null);
      setSelectedInvoiceIdFromTimeline(null);
      setSelectedHearingIdFromTimeline(null);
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
      setSelectedTaskIdFromTimeline(null);
      setTasksNav({ mode: "list", taskTitle: null });
    }
    if (newTab !== "services") {
      setServicesNav({ mode: "list", serviceTitle: null });
    }
    setActiveTab(newTab);
  };

  // Show loading spinner while restoring Supabase session
  if (isLoading) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          styles.loadingCenter,
          { backgroundColor: bgScreen },
        ]}
      >
        <StatusBar style={isDark ? "light" : "dark"} />
        <ActivityIndicator
          size="large"
          color={isDark ? "#E3E3E3" : "#37352F"}
        />
      </SafeAreaView>
    );
  }

  // If authenticated (real Supabase or Demo), onboarded, and unlocked, show the 5-tab application view
  if (role && !needsInvite && !isLocked && onboardingStep === "none") {
    // Determine Header properties: Title, subtitle, showBack, onBack, rightAction, onRightPress
    let headerTitle = APP_NAME;
    let headerSubtitle: string | undefined = undefined;
    let showBack = false;
    let onBackAction: (() => void) | undefined = undefined;
    let leftAction: HeaderLeftAction = "none";
    let onLeftPress: (() => void) | undefined = undefined;
    let leftBadge = false;
    let rightAction: HeaderRightAction = "none";
    let onRightPress: (() => void) | undefined = undefined;
    let secondaryRightAction: HeaderRightAction = "none";
    let onSecondaryRightPress: (() => void) | undefined = undefined;

    if (isAccountSettingsOpen) {
      if (accountSubScreen === "certificate") {
        headerTitle = "Свідоцтво адвоката";
        showBack = true;
        onBackAction = () => setAccountSubScreen(null);
        rightAction = "edit";
        onRightPress = () => setAccountSubScreen("certificate-edit");
      } else if (accountSubScreen === "certificate-edit") {
        headerTitle = "Редагувати свідоцтво";
        showBack = true;
        onBackAction = () => setAccountSubScreen("certificate");
        rightAction = "confirm";
        onRightPress = () => accountEditRef.current?.();
      } else if (accountSubScreen === "contacts") {
        headerTitle = "Контактна інформація";
        showBack = true;
        onBackAction = () => setAccountSubScreen(null);
        rightAction = "edit";
        onRightPress = () => setAccountSubScreen("contacts-edit");
      } else if (accountSubScreen === "contacts-edit") {
        headerTitle = "Редагувати контакти";
        showBack = true;
        onBackAction = () => setAccountSubScreen("contacts");
        rightAction = "confirm";
        onRightPress = () => accountEditRef.current?.();
      } else if (accountSubScreen === "banking") {
        headerTitle = "Банківські реквізити";
        headerSubtitle = pluralizeUk(
          bankTemplates.length,
          "шаблон",
          "шаблони",
          "шаблонів",
        );
        showBack = true;
        onBackAction = () => setAccountSubScreen(null);
        rightAction = "add";
        onRightPress = () => setAccountSubScreen("banking-create");
      } else if (accountSubScreen === "banking-create") {
        headerTitle = "Нові реквізити";
        showBack = true;
        onBackAction = () => setAccountSubScreen("banking");
        rightAction = "confirm";
        onRightPress = () => accountEditRef.current?.();
      } else if (accountSubScreen === "banking-edit") {
        headerTitle = "Редагувати реквізити";
        showBack = true;
        onBackAction = () => setAccountSubScreen("banking");
        rightAction = "confirm";
        onRightPress = () => accountEditRef.current?.();
      } else if (accountSubScreen === "general") {
        headerTitle = "Загальні";
        showBack = true;
        onBackAction = () => setAccountSubScreen(null);
      } else if (accountSubScreen === "security") {
        headerTitle = "Безпека";
        showBack = true;
        onBackAction = () => setAccountSubScreen(null);
      } else if (accountSubScreen === "notifications") {
        headerTitle = "Сповіщення";
        showBack = true;
        onBackAction = () => setAccountSubScreen(null);
      } else {
        headerTitle = "Налаштування";
        showBack = true;
        onBackAction = () => {
          setAccountSubScreen(null);
          setIsAccountSettingsOpen(false);
        };
      }
    } else if (activeTab === "timeline") {
      headerTitle = APP_NAME;
      rightAction = "profile";
      onRightPress = () => setIsAccountSettingsOpen(true);
    } else if (activeTab === "messages") {
      if (activeChatClientId) {
        const activeChatClient = [...clients, ...blockedClients].find(
          (c) => c.id === activeChatClientId,
        );
        if (role === "client") {
          headerTitle = lawyerProfile.name || "Адвокат";
        } else {
          headerTitle = activeChatClient ? activeChatClient.name : "Чат";
        }
        const messagesCount = activeChatClient?.messages.length ?? 0;
        headerSubtitle = pluralizeUk(
          messagesCount,
          "повідомлення",
          "повідомлення",
          "повідомлень",
        );
        showBack = true;
        onBackAction = () => {
          if (chatReturnContext?.from === "cases") {
            const targetCaseId = chatReturnContext.caseId;
            const targetSubScreen = chatReturnContext.subScreen ?? null;
            setActiveChatClientId(null);
            setChatReturnContext(null);
            setSelectedCaseIdFromTimeline(targetCaseId);
            setSelectedCaseSubScreenFromTimeline(targetSubScreen);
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
        headerTitle = "Чати";
        const contactsCount = role === "client" ? 1 : clients.length;
        headerSubtitle = pluralizeUk(
          contactsCount,
          "контакт",
          "контакти",
          "контактів",
        );
        showBack = true;
        onBackAction = () => setActiveTab(chatListReturnTab);
      }
      rightAction = "none";
    } else if (activeTab === "cases") {
      if (caseNav.formTitle) {
        headerTitle = caseNav.formTitle;
        showBack = true;
        onBackAction = () => {
          caseNavBackRef.current?.();
        };
        rightAction = caseNav.formRightAction === "none" ? "none" : "confirm";
        onRightPress =
          rightAction === "confirm"
            ? () => caseHeaderActionRef.current?.()
            : undefined;
      } else if (caseNav.subScreen) {
        const subTitles: Record<string, string> = {
          docs: "Документи",
          hearings:
            caseNav.detailType === "hearing" ? "Деталі засідання" : "Засідання",
          invoices:
            caseNav.detailType === "invoice" ? "Деталі рахунку" : "Рахунки",
          tasks: caseNav.detailType === "task" ? "Деталі задачі" : "Завдання",
          stateHistory: "Історія справи",
          lawyerProfile: "Адвокат",
        };
        headerTitle = subTitles[caseNav.subScreen] ?? "Справа";
        if (!caseNav.detailType) {
          const activeCase = [...cases, ...archivedCases].find(
            (c) => c.id === caseNav.caseId,
          );
          if (caseNav.subScreen === "docs") {
            headerSubtitle = pluralizeUk(
              activeCase?.documents.length ?? 0,
              "документ",
              "документи",
              "документів",
            );
          } else if (caseNav.subScreen === "hearings") {
            headerSubtitle = pluralizeUk(
              activeCase?.hearings.length ?? 0,
              "засідання",
              "засідання",
              "засідань",
            );
          } else if (caseNav.subScreen === "invoices") {
            const caseInvoicesCount = invoices.filter(
              (inv) => inv.caseId === caseNav.caseId,
            ).length;
            headerSubtitle = pluralizeUk(
              caseInvoicesCount,
              "рахунок",
              "рахунки",
              "рахунків",
            );
          } else if (caseNav.subScreen === "tasks") {
            const caseTasksCount = (activeCase?.tasks ?? []).filter(
              (t) => !(role === "client" && t.isInternal),
            ).length;
            headerSubtitle = pluralizeUk(
              caseTasksCount,
              "завдання",
              "завдання",
              "завдань",
            );
          } else if (caseNav.subScreen === "stateHistory") {
            const historyCount =
              (activeCase?.stateHistory?.length ?? 0) > 0
                ? activeCase!.stateHistory!.length
                : activeCase?.currentPublicState?.trim()
                  ? 1
                  : 0;
            headerSubtitle = pluralizeUk(
              historyCount,
              "запис",
              "записи",
              "записів",
            );
          }
        }
        showBack = true;
        onBackAction = () => {
          if (caseNavBackRef.current) {
            caseNavBackRef.current();
          }
        };

        if (caseNav.subScreen === "docs") {
          if (role !== "lawyer") {
            rightAction = "none";
          } else {
            rightAction = "add";
            onRightPress = () => caseHeaderActionRef.current?.();
          }
        } else if (caseNav.subScreen === "hearings") {
          if (caseNav.detailType === "hearing") {
            if (role === "lawyer") {
              rightAction = "edit";
              onRightPress = () => caseHeaderActionRef.current?.();
            } else {
              rightAction = "none";
            }
          } else {
            const activeCase = [...cases, ...archivedCases].find(
              (c) => c.id === caseNav.caseId,
            );
            const handleSyncHearingsToCalendar = () => {
              const caseHearings = activeCase?.hearings ?? [];
              if (caseHearings.length === 0) {
                toast.info(
                  "Календар",
                  "У цій справі ще немає засідань для експорту.",
                );
                return;
              }
              Alert.alert(
                "Внести в календар?",
                `Додати всі засідання (${caseHearings.length}) справи № ${activeCase?.caseNumber ?? ""} до календаря телефону?`,
                [
                  { text: "Скасувати", style: "cancel" },
                  {
                    text: "Додати",
                    onPress: () => {
                      void (async () => {
                        const result = await exportHearingsToDeviceCalendar(
                          caseHearings,
                          activeCase?.caseNumber,
                        );
                        if (result.error) {
                          toast.error("Календар", result.error);
                          return;
                        }
                        if (result.added > 0) {
                          toast.success(
                            "Календар",
                            `Додано засідань до календаря: ${result.added}`,
                          );
                        } else {
                          toast.info(
                            "Календар",
                            "Не вдалося додати засідання — перевірте формат дати.",
                          );
                        }
                      })();
                    },
                  },
                ],
              );
            };

            if (role === "lawyer") {
              secondaryRightAction = "calendar";
              onSecondaryRightPress = handleSyncHearingsToCalendar;
              rightAction = "add";
              onRightPress = () => caseHeaderActionRef.current?.();
            } else {
              rightAction = "calendar";
              onRightPress = handleSyncHearingsToCalendar;
            }
          }
        } else if (caseNav.subScreen === "invoices") {
          if (role !== "lawyer") {
            rightAction = "none";
          } else if (caseNav.detailType === "invoice") {
            rightAction = "edit";
            onRightPress = () => caseHeaderActionRef.current?.();
          } else {
            rightAction = "add";
            onRightPress = () => caseHeaderActionRef.current?.();
          }
        } else if (caseNav.subScreen === "tasks") {
          if (caseNav.detailType === "task") {
            const canEdit = Boolean(caseNav.canEditTask);
            rightAction = canEdit ? "edit" : "none";
            onRightPress = canEdit
              ? () => caseHeaderActionRef.current?.()
              : undefined;
          } else {
            rightAction = "add";
            onRightPress = () => caseHeaderActionRef.current?.();
          }
        } else {
          rightAction = "none";
        }
      } else if (caseNav.caseTitle) {
        headerTitle = "Деталі справи";
        showBack = true;
        onBackAction = () => {
          setSelectedCaseIdFromTimeline(null);
          if (caseNavBackRef.current) {
            caseNavBackRef.current();
          }
        };
        rightAction = role === "lawyer" ? "edit" : "none";
        onRightPress =
          role === "lawyer" ? () => caseHeaderActionRef.current?.() : undefined;
      } else {
        headerTitle = role === "lawyer" ? "Справи" : "Мої справи";
        headerSubtitle = pluralizeUk(cases.length, "справа", "справи", "справ");
        rightAction = role === "lawyer" ? "add" : "none";
        onRightPress =
          role === "lawyer" ? () => caseHeaderActionRef.current?.() : undefined;
      }
    } else if (activeTab === "clients") {
      if (clientNav.isCreating) {
        headerTitle = "Новий клієнт";
        showBack = true;
        onBackAction = () => {
          clientNavBackRef.current?.();
        };
        rightAction = "confirm";
        onRightPress = () => clientAddActionRef.current?.();
      } else if (clientNav.clientName) {
        headerTitle = "Клієнт";
        showBack = true;
        onBackAction = () => {
          if (clientReturnContext?.from === "cases") {
            const targetCaseId = clientReturnContext.caseId;
            setClientReturnContext(null);
            setSelectedClientIdForClientsTab(null);
            setClientNav({ clientName: null });
            setSelectedCaseIdFromTimeline(targetCaseId);
            setActiveTab("cases");
            return;
          }
          setSelectedClientIdForClientsTab(null);
          if (clientNavBackRef.current) {
            clientNavBackRef.current();
          }
        };
        rightAction = "more";
        onRightPress = () => clientMoreActionRef.current?.();
      } else {
        headerTitle = "Клієнти";
        headerSubtitle = pluralizeUk(
          clients.length,
          "клієнт",
          "клієнти",
          "клієнтів",
        );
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
        rightAction = tasksNav.hideRightAction ? "none" : "confirm";
        onRightPress = tasksNav.hideRightAction
          ? undefined
          : () => tasksHeaderActionRef.current?.();
      } else if (tasksNav.mode === "edit") {
        headerTitle = "Редагувати задачу";
        showBack = true;
        onBackAction = () => {
          tasksNavBackRef.current?.();
        };
        rightAction = "confirm";
        onRightPress = () => tasksHeaderActionRef.current?.();
      } else if (tasksNav.mode === "detail") {
        headerTitle = "Деталі задачі";
        showBack = true;
        onBackAction = () => {
          tasksNavBackRef.current?.();
        };
        const canEdit = Boolean(tasksNav.canEdit);
        rightAction = canEdit ? "edit" : "none";
        onRightPress = canEdit
          ? () => tasksHeaderActionRef.current?.()
          : undefined;
      } else {
        headerTitle = "Завдання";
        const totalTasksCount =
          cases.reduce(
            (acc, c) =>
              acc +
              c.tasks.filter((t) => !(role === "client" && t.isInternal))
                .length,
            0,
          ) +
          standaloneTasks.filter((t) => !(role === "client" && t.isInternal))
            .length;
        headerSubtitle = pluralizeUk(
          totalTasksCount,
          "завдання",
          "завдання",
          "завдань",
        );
        rightAction = "add";
        onRightPress = () => tasksHeaderActionRef.current?.();
      }
    } else if (activeTab === "services") {
      if (servicesNav.mode === "create") {
        headerTitle = "Нова послуга";
        showBack = true;
        onBackAction = () => {
          servicesNavBackRef.current?.();
        };
        rightAction = "confirm";
        onRightPress = () => servicesHeaderActionRef.current?.();
      } else if (servicesNav.mode === "edit") {
        headerTitle = "Редагувати послугу";
        showBack = true;
        onBackAction = () => {
          servicesNavBackRef.current?.();
        };
        rightAction = "confirm";
        onRightPress = () => servicesHeaderActionRef.current?.();
      } else if (servicesNav.mode === "detail") {
        headerTitle = "Деталі послуги";
        showBack = true;
        onBackAction = () => {
          servicesNavBackRef.current?.();
        };
        rightAction = role === "lawyer" ? "edit" : "none";
        onRightPress =
          role === "lawyer"
            ? () => servicesHeaderActionRef.current?.()
            : undefined;
      } else {
        headerTitle = "Послуги";
        headerSubtitle = pluralizeUk(
          services.length,
          "послуга",
          "послуги",
          "послуг",
        );
        rightAction = role === "lawyer" ? "add" : "none";
        onRightPress =
          role === "lawyer"
            ? () => servicesHeaderActionRef.current?.()
            : undefined;
      }
    }

    if (!isAccountSettingsOpen && activeTab !== "messages" && !showBack) {
      leftAction = "chat";
      onLeftPress = handleOpenChatsList;
      leftBadge = unreadCount > 0;
    }

    return (
      <View style={[styles.mainContainer, { backgroundColor: bgScreen }]}>
        <StatusBar style={isDark ? "light" : "dark"} />

        {/* Global Native-style Status/Header bar extending to top */}
        <AppHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          showBack={showBack}
          onBack={onBackAction}
          leftAction={leftAction}
          onLeftPress={onLeftPress}
          leftBadge={leftBadge}
          rightAction={rightAction}
          onRightPress={onRightPress}
          secondaryRightAction={secondaryRightAction}
          onSecondaryRightPress={onSecondaryRightPress}
        />

        {/* Main content or Account settings screen */}
        <View style={styles.tabContentContainer}>
          <ScreenTransition
            group="root"
            depth={isAccountSettingsOpen ? 1 : 0}
            screenKey={isAccountSettingsOpen ? "settings" : activeTab}
          >
            {isAccountSettingsOpen ? (
              <AccountSettingsScreen
                onBack={() => {
                  setAccountSubScreen(null);
                  setIsAccountSettingsOpen(false);
                }}
                onSwitchRole={() => {
                  setAccountSubScreen(null);
                  setIsAccountSettingsOpen(false);
                  resetRole();
                }}
                activeSubScreen={accountSubScreen}
                onSelectSubScreen={setAccountSubScreen}
                editTriggerRef={accountEditRef}
              />
            ) : (
              <>
                {activeTab === "timeline" && (
                  <TimelineScreen
                    onNavigate={(tab, contextData) => {
                      setSelectedCaseIdFromTimeline(
                        contextData?.caseId ?? null,
                      );
                      setSelectedCaseSubScreenFromTimeline(
                        contextData?.subScreen ?? null,
                      );
                      setSelectedInvoiceIdFromTimeline(
                        contextData?.invoiceId ?? null,
                      );
                      setSelectedHearingIdFromTimeline(
                        contextData?.hearingId ?? null,
                      );
                      setSelectedTaskIdFromTimeline(
                        contextData?.taskId ?? null,
                      );
                      if (tab === "messages") {
                        setChatListReturnTab("timeline");
                        if (contextData?.clientId) {
                          setActiveChatClientId(contextData.clientId);
                        }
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
                    onOpenChat={(clientId, caseId, subScreen) => {
                      setActiveChatClientId(clientId);
                      setChatReturnContext({
                        from: "cases",
                        caseId,
                        subScreen: subScreen ?? null,
                      });
                      setSelectedCaseIdFromTimeline(caseId);
                      setSelectedCaseSubScreenFromTimeline(subScreen ?? null);
                      setActiveTab("messages");
                    }}
                    onOpenClientDetail={(clientId, caseId) => {
                      setSelectedClientIdForClientsTab(clientId);
                      setClientReturnContext({ from: "cases", caseId });
                      setActiveTab("clients");
                    }}
                    initialSelectedCaseId={selectedCaseIdFromTimeline}
                    initialSubScreen={selectedCaseSubScreenFromTimeline}
                    initialSelectedInvoiceId={selectedInvoiceIdFromTimeline}
                    initialSelectedHearingId={selectedHearingIdFromTimeline}
                    initialSelectedTaskId={selectedTaskIdFromTimeline}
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
                      setClientReturnContext(null);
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
                    initialSelectedTaskId={selectedTaskIdFromTimeline}
                    onOpenCaseDetail={(caseId) => {
                      setSelectedCaseIdFromTimeline(caseId);
                      setActiveTab("cases");
                    }}
                    onTasksNavChange={setTasksNav}
                    activeTasksNavRef={tasksNavBackRef}
                    headerActionRef={tasksHeaderActionRef}
                  />
                )}
                {activeTab === "services" && (
                  <ServicesScreen
                    onOpenChatWithService={() => {
                      setChatListReturnTab("services");
                      setActiveChatClientId(user?.id ?? "client-kovalenko");
                      setActiveTab("messages");
                    }}
                    onServicesNavChange={setServicesNav}
                    activeServicesNavRef={servicesNavBackRef}
                    headerActionRef={servicesHeaderActionRef}
                  />
                )}
              </>
            )}
          </ScreenTransition>
        </View>

        {/* Hide Bottom Tab Bar while inside an active chat so keyboard pushes input cleanly */}
        {!(activeTab === "messages" && Boolean(activeChatClientId)) && (
          <BottomTabBar
            activeTab={activeTab}
            onTabChange={handleTabChange}
            unreadCount={role === "lawyer" ? unreadCount : 0}
            role={role}
          />
        )}
      </View>
    );
  }

  // AUTH / INVITE / BIOMETRIC LOCK SCREEN
  return <AuthScreen />;
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  loadingCenter: {
    justifyContent: "center",
    alignItems: "center",
  },
  tabContentContainer: {
    flex: 1,
  },
});
