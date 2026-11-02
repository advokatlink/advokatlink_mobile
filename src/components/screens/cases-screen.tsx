import {
  Badge,
  BadgeText,
  Box,
  Button,
  ButtonText,
  Card,
  Heading,
  HStack,
  Text,
  useGluestack,
  VStack,
} from "@/components/ui";
import {
  CalendarIcon,
  ChatIcon,
  CheckSquareIcon,
  EditIcon,
  FileTextIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  PlusIcon,
  ReceiptIcon,
  UserIcon,
} from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { lawyerMockUser, useRole } from "@/context/role-context";
import { CaseItem } from "@/data/mock-data";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type CaseSectionTab = "docs" | "hearings" | "invoices" | "tasks";

export interface CaseNavState {
  caseTitle: string | null;
  caseNumber: string | null;
  subScreen: CaseSectionTab | null;
}

interface CasesScreenProps {
  onOpenChat?: () => void;
  initialSelectedCaseId?: string | null;
  onCaseNavChange?: (nav: CaseNavState) => void;
  activeCaseNavRef?: React.MutableRefObject<(() => boolean) | null>;
}

export function CasesScreen({
  onOpenChat,
  initialSelectedCaseId,
  onCaseNavChange,
  activeCaseNavRef,
}: CasesScreenProps) {
  const {
    cases,
    updateCasePublicState,
    addNoteToCase,
    updateNoteInCase,
    addCase,
    proposeTask,
    approveTask,
    invoices,
  } = useAppData();
  const { role } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Filter cases for client vs lawyer
  const displayCases =
    role === "client"
      ? cases.filter((c) => c.clientId === "client-kovalenko")
      : cases;

  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(() => {
    if (initialSelectedCaseId) {
      return cases.find((c) => c.id === initialSelectedCaseId) ?? null;
    }
    return null;
  });
  const [activeCaseSubScreen, setActiveCaseSubScreen] =
    useState<CaseSectionTab | null>(null);

  // Notify parent of nav state change
  React.useEffect(() => {
    if (onCaseNavChange) {
      onCaseNavChange({
        caseTitle: selectedCase ? selectedCase.title : null,
        caseNumber: selectedCase ? selectedCase.caseNumber : null,
        subScreen: activeCaseSubScreen,
      });
    }
  }, [selectedCase, activeCaseSubScreen, onCaseNavChange]);

  // Provide back handler to parent
  React.useEffect(() => {
    if (activeCaseNavRef) {
      activeCaseNavRef.current = () => {
        if (activeCaseSubScreen) {
          setActiveCaseSubScreen(null);
          return true; // handled
        }
        if (selectedCase) {
          setSelectedCase(null);
          return true; // handled
        }
        return false; // not handled
      };
    }
  }, [activeCaseSubScreen, selectedCase, activeCaseNavRef]);

  // Modal: Create Case (Lawyer)
  const [isCreateCaseOpen, setIsCreateCaseOpen] = useState(false);
  const [newCaseNumber, setNewCaseNumber] = useState("");
  const [newCaseTitle, setNewCaseTitle] = useState("");
  const [newCaseType, setNewCaseType] = useState<
    "Цивільна" | "Господарська" | "Кримінальна" | "Адміністративна"
  >("Цивільна");
  const [newCaseClientName, setNewCaseClientName] = useState("");

  // Modal: Edit Public State (Lawyer)
  const [isEditStateOpen, setIsEditStateOpen] = useState(false);
  const [newStateText, setNewStateText] = useState("");

  // Modal: Add Note (Lawyer)
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [newNoteText, setNewNoteText] = useState("");

  // Modal: Edit Note (Lawyer)
  const [editingNote, setEditingNote] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const [editNoteText, setEditNoteText] = useState("");

  // Modal: Propose Task (Client)
  const [isProposeTaskOpen, setIsProposeTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");

  const handleCreateCase = () => {
    if (
      !newCaseNumber.trim() ||
      !newCaseTitle.trim() ||
      !newCaseClientName.trim()
    ) {
      Alert.alert(
        "Помилка",
        "Будь ласка, заповніть номер справи, назву та клієнта.",
      );
      return;
    }

    addCase({
      caseNumber: newCaseNumber.trim(),
      title: newCaseTitle.trim(),
      caseType: newCaseType,
      clientName: newCaseClientName.trim(),
    });

    setIsCreateCaseOpen(false);
    setNewCaseNumber("");
    setNewCaseTitle("");
    setNewCaseClientName("");
    Alert.alert("Створено", "Нову справу успішно додано!");
  };

  const handleSavePublicState = () => {
    if (!selectedCase || !newStateText.trim()) return;
    updateCasePublicState(selectedCase.id, newStateText.trim());
    setSelectedCase((prev) =>
      prev ? { ...prev, currentPublicState: newStateText.trim() } : null,
    );
    setIsEditStateOpen(false);
    setNewStateText("");
    Alert.alert("Успіх", "Стан справи оновлено!");
  };

  const handleAddNote = () => {
    if (!selectedCase || !newNoteText.trim()) return;
    addNoteToCase(selectedCase.id, newNoteText.trim());
    setIsAddNoteOpen(false);
    setNewNoteText("");
    Alert.alert("Збережено", "Особисту нотатку додано до справи!");
  };

  const handleOpenEditNote = (note: { id: string; text: string }) => {
    setEditingNote(note);
    setEditNoteText(note.text);
  };

  const handleSaveEditNote = () => {
    if (!selectedCase || !editingNote || !editNoteText.trim()) return;
    updateNoteInCase(selectedCase.id, editingNote.id, editNoteText.trim());
    setEditingNote(null);
    setEditNoteText("");
    Alert.alert("Оновлено", "Нотатку успішно відредаговано!");
  };

  const handleProposeTask = () => {
    if (!selectedCase || !newTaskTitle.trim()) return;
    proposeTask(selectedCase.id, newTaskTitle.trim());
    setIsProposeTaskOpen(false);
    setNewTaskTitle("");
    Alert.alert("Надіслано", "Вашу задачу надіслано адвокату на розгляд!");
  };

  const modalBg = isDark ? "#1E293B" : "#FFFFFF";
  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";
  const sectionBtnBg = isDark ? "#1E293B" : "#FFFFFF";
  const sectionBtnBorder = isDark ? "#334155" : "#E2E8F0";
  const sectionBtnActiveBg = isDark ? "#1E3A8A" : "#EFF6FF";
  const sectionBtnActiveBorder = isDark ? "#3B82F6" : "#2563EB";

  // CASE DETAIL VIEW
  if (selectedCase) {
    const currentCase =
      cases.find((c) => c.id === selectedCase.id) ?? selectedCase;
    const caseInvoices = invoices.filter(
      (inv) => inv.caseId === currentCase.id,
    );

    // Dynamic style for back button based on theme
    const backBtnBg = isDark ? "#334155" : "#F1F5F9";
    const backBtnText = isDark ? "#F8FAFC" : "#0F172A";

    // SUB-SCREEN: Documents
    if (activeCaseSubScreen === "docs") {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.subScreenCard}>
            <VStack space="sm">
              <HStack style={styles.justifyBetween}>
                <Heading size="sm">Документи</Heading>
                <Button
                  size="xs"
                  action="secondary"
                  onPress={() =>
                    Linking.openURL(currentCase.googleDriveFolderUrl).catch(
                      () =>
                        Alert.alert(
                          "Помилка",
                          "Не вдалося відкрити посилання на Google Drive",
                        ),
                    )
                  }
                >
                  <ButtonText>Відкрити Google Drive ↗</ButtonText>
                </Button>
              </HStack>

              <VStack space="xs" style={styles.mt2}>
                {currentCase.documents.map((doc) => (
                  <HStack key={doc.id} style={styles.docRow}>
                    <HStack space="xs" style={styles.flex1}>
                      <FileTextIcon size={16} color="#3B82F6" />
                      <Text size="xs">{doc.title}</Text>
                    </HStack>
                    <Text size="2xs" subtle>
                      {doc.dateAdded}
                    </Text>
                  </HStack>
                ))}
              </VStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Hearings
    if (activeCaseSubScreen === "hearings") {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <VStack space="sm">
            {currentCase.hearings.length === 0 ? (
              <Card variant="elevated" style={styles.subScreenCard}>
                <Text size="xs" subtle>
                  Засідань наразі не призначено.
                </Text>
              </Card>
            ) : (
              currentCase.hearings.map((h) => (
                <Card key={h.id} variant="elevated" style={styles.itemCard}>
                  <VStack space="xs">
                    <HStack style={styles.justifyBetween}>
                      <Text size="sm" weight="bold">
                        {h.date} о {h.time}
                      </Text>
                      <Badge
                        action={h.status === "Призначено" ? "warning" : "muted"}
                      >
                        <BadgeText
                          action={
                            h.status === "Призначено" ? "warning" : "muted"
                          }
                        >
                          {h.format}
                        </BadgeText>
                      </Badge>
                    </HStack>
                    <Text size="xs" subtle style={styles.mt1}>
                      {h.court} • {h.room}
                    </Text>
                    {Boolean(h.judge) && (
                      <Text size="2xs" subtle>
                        {h.judge}
                      </Text>
                    )}
                  </VStack>
                </Card>
              ))
            )}
          </VStack>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Invoices
    if (activeCaseSubScreen === "invoices") {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <VStack space="sm">
            {caseInvoices.length === 0 ? (
              <Card variant="elevated" style={styles.subScreenCard}>
                <Text size="xs" subtle>
                  Рахунків за цією справою немає.
                </Text>
              </Card>
            ) : (
              caseInvoices.map((inv) => (
                <Card key={inv.id} variant="elevated" style={styles.itemCard}>
                  <VStack space="xs">
                    <HStack style={styles.justifyBetween}>
                      <VStack space="2xs">
                        <Text size="xs" weight="bold">
                          Рахунок № {inv.number}
                        </Text>
                        <Text size="2xs" subtle>
                          {inv.serviceTitle}
                        </Text>
                      </VStack>
                      <Badge
                        action={
                          inv.status === "Оплачено" ? "success" : "warning"
                        }
                      >
                        <BadgeText
                          action={
                            inv.status === "Оплачено" ? "success" : "warning"
                          }
                        >
                          {inv.status}
                        </BadgeText>
                      </Badge>
                    </HStack>
                    <Text size="sm" weight="bold" style={styles.mt1}>
                      {inv.amount.toLocaleString()} грн
                    </Text>
                  </VStack>
                </Card>
              ))
            )}
          </VStack>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Tasks
    if (activeCaseSubScreen === "tasks") {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          {role === "lawyer" && (
            <Button
              size="xs"
              action="primary"
              onPress={() => setIsProposeTaskOpen(true)}
              style={{ marginBottom: 12 }}
            >
              <ButtonText>+ Додати задачу</ButtonText>
            </Button>
          )}
          <VStack space="sm">
            {role === "client" && (
              <HStack style={[styles.justifyBetween, styles.mb2]}>
                <Text size="xs" subtle weight="semibold">
                  Задачі у справі
                </Text>
                <Button
                  size="xs"
                  action="primary"
                  onPress={() => setIsProposeTaskOpen(true)}
                >
                  <ButtonText>+ Запропонувати задачу</ButtonText>
                </Button>
              </HStack>
            )}

            {currentCase.tasks
              .filter((t) => (role === "client" ? !t.isInternal : true))
              .map((task) => (
                <Card key={task.id} variant="elevated" style={styles.itemCard}>
                  <VStack space="xs">
                    <HStack style={styles.justifyBetween}>
                      <VStack space="2xs" style={styles.flex1}>
                        <HStack space="2xs" style={styles.taskStackHeader}>
                          <HStack>
                            {task.isInternal && (
                              <LockIcon size={14} color="#868686" />
                            )}
                            <Badge
                              action={
                                task.status === "Виконано"
                                  ? "success"
                                  : task.status === "Очікує погодження"
                                    ? "warning"
                                    : "info"
                              }
                            >
                              <BadgeText
                                action={
                                  task.status === "Виконано"
                                    ? "success"
                                    : task.status === "Очікує погодження"
                                      ? "warning"
                                      : "info"
                                }
                              >
                                {task.status}
                              </BadgeText>
                            </Badge>
                          </HStack>

                          <Text size="xs" subtle>
                            До: {task.dueDate}
                          </Text>
                        </HStack>
                        <Text
                          size="sm"
                          weight="semibold"
                          style={{ marginTop: 8 }}
                        >
                          {task.title}
                        </Text>
                      </VStack>
                    </HStack>

                    {role === "client" &&
                      task.status === "Очікує погодження" && (
                        <HStack space="xs" style={styles.mt2}>
                          <Button
                            size="xs"
                            action="positive"
                            onPress={() => approveTask(currentCase.id, task.id)}
                          >
                            <ButtonText>Погодити задачу</ButtonText>
                          </Button>
                        </HStack>
                      )}
                  </VStack>
                </Card>
              ))}
          </VStack>

          {/* Modal for proposing task inside subscreen */}
          <Modal visible={isProposeTaskOpen} transparent animationType="fade">
            <View style={styles.modalOverlay}>
              <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
                <Heading size="md" style={styles.mb2}>
                  Запропонувати задачу адвокату
                </Heading>
                <TextInput
                  placeholder="Опишіть дію або документ..."
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  multiline
                  numberOfLines={3}
                  value={newTaskTitle}
                  onChangeText={setNewTaskTitle}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />
                <HStack space="sm" style={styles.modalButtons}>
                  <Button
                    size="sm"
                    variant="outline"
                    action="default"
                    onPress={() => setIsProposeTaskOpen(false)}
                  >
                    <ButtonText>Скасувати</ButtonText>
                  </Button>
                  <Button
                    size="sm"
                    action="primary"
                    onPress={handleProposeTask}
                  >
                    <ButtonText>Надіслати</ButtonText>
                  </Button>
                </HStack>
              </View>
            </View>
          </Modal>
        </ScrollView>
      );
    }

    // MAIN CASE SCREEN (ONLY: Title, State card, Section buttons, Client/Lawyer card)
    return (
      <ScrollView contentContainerStyle={styles.container}>
        {/* 1. TOP HEADER: TITLE & CASE NUMBER */}
        <VStack space="2xs" style={styles.caseHeaderSection}>
          <Heading size="xl">{currentCase.title}</Heading>
          <Text size="sm" weight="semibold" style={styles.caseNumberText}>
            Справа № {currentCase.caseNumber}
          </Text>
        </VStack>

        {/* 3. CARDS / BUTTONS ROW: ДОКУМЕНТИ | ЗАСІДАННЯ | РАХУНКИ | ЗАДАЧІ */}
        <HStack space="xs" style={styles.sectionButtonsRow}>
          {/* 1. Документи */}
          <TouchableOpacity
            onPress={() => setActiveCaseSubScreen("docs")}
            activeOpacity={0.7}
            style={[
              styles.sectionButton,
              { backgroundColor: sectionBtnBg, borderColor: sectionBtnBorder },
            ]}
          >
            <HStack style={styles.caseButtons}>
              <Box style={styles.caseButtonIcon}>
                <FileTextIcon
                  size={24}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
              </Box>
              <View style={styles.itemCountBadge}>
                <Text size="2xs" weight="bold" style={styles.itemCountText}>
                  {currentCase.documents.length}
                </Text>
              </View>
            </HStack>
            <HStack>
              <Text size="xs" weight="medium">
                Документи
              </Text>
            </HStack>
          </TouchableOpacity>

          {/* 2. Засідання */}
          <TouchableOpacity
            onPress={() => setActiveCaseSubScreen("hearings")}
            activeOpacity={0.7}
            style={[
              styles.sectionButton,
              { backgroundColor: sectionBtnBg, borderColor: sectionBtnBorder },
            ]}
          >
            <HStack style={styles.caseButtons}>
              <Box style={styles.caseButtonIcon}>
                <CalendarIcon
                  size={24}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
              </Box>
              <View style={styles.itemCountBadge}>
                <Text size="2xs" weight="bold" style={styles.itemCountText}>
                  {currentCase.hearings.length}
                </Text>
              </View>
            </HStack>
            <HStack>
              <Text size="xs" weight="medium">
                Засідання
              </Text>
            </HStack>
          </TouchableOpacity>

          {/* 3. Рахунки */}
          <TouchableOpacity
            onPress={() => setActiveCaseSubScreen("invoices")}
            activeOpacity={0.7}
            style={[
              styles.sectionButton,
              { backgroundColor: sectionBtnBg, borderColor: sectionBtnBorder },
            ]}
          >
            <HStack style={styles.caseButtons}>
              <Box style={styles.caseButtonIcon}>
                <ReceiptIcon size={24} color={isDark ? "#94A3B8" : "#64748B"} />
              </Box>
              <View style={styles.itemCountBadge}>
                <Text size="2xs" weight="bold" style={styles.itemCountText}>
                  {caseInvoices.length}
                </Text>
              </View>
            </HStack>
            <HStack>
              <Text size="xs" weight="medium">
                Рахунки
              </Text>
            </HStack>
          </TouchableOpacity>

          {/* 4. Задачі */}
          <TouchableOpacity
            onPress={() => setActiveCaseSubScreen("tasks")}
            activeOpacity={0.7}
            style={[
              styles.sectionButton,
              { backgroundColor: sectionBtnBg, borderColor: sectionBtnBorder },
            ]}
          >
            <HStack style={styles.caseButtons}>
              <Box style={styles.caseButtonIcon}>
                <CheckSquareIcon
                  size={24}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
              </Box>
              <View style={styles.itemCountBadge}>
                <Text size="2xs" weight="bold" style={styles.itemCountText}>
                  {currentCase.tasks.length}
                </Text>
              </View>
            </HStack>
            <HStack>
              <Text size="xs" weight="medium">
                Задачі
              </Text>
            </HStack>
          </TouchableOpacity>
        </HStack>

        <Heading size="xs" style={styles.subHeading}>
          Стан справи
        </Heading>
        {/* 2. CARD: PUBLIC CASE STATE */}
        <Card variant="elevated" style={styles.stateCard}>
          <VStack space="sm">
            <HStack style={{ alignItems: "flex-start" }}>
              <Text size="sm" style={styles.stateText}>
                «{currentCase.currentPublicState}»
              </Text>
            </HStack>
            <Text size="2xs" subtle>
              {currentCase.stateUpdatedAt}
            </Text>
            {role === "lawyer" && (
              <Button
                size="xs"
                action="default"
                variant="outline"
                onPress={() => {
                  setNewStateText(currentCase.currentPublicState);
                  setIsEditStateOpen(true);
                }}
              >
                <ButtonText>Оновити стан справи</ButtonText>
              </Button>
            )}
          </VStack>
        </Card>

        <HStack>
          {role === "client" ? (
            <Heading size="xs" style={styles.subHeading}>
              Адвокат
            </Heading>
          ) : (
            <Heading size="xs" style={styles.subHeading}>
              Клієнт
            </Heading>
          )}
        </HStack>
        {/* 4. КАРТКА: КЛІЄНТ (для адвоката) або АДВОКАТ (для клієнта з діями) */}
        {role === "client" ? (
          <Card variant="elevated" style={styles.clientSectionCard}>
            <VStack space="sm">
              <HStack space="xs" style={styles.alignCenter}>
                <UserIcon size={18} color="#2563EB" />
              </HStack>
              <Text size="sm" weight="semibold">
                {lawyerMockUser.name}
              </Text>
              <Text size="xs" subtle>
                Тел: {lawyerMockUser.phone ?? "+380501234567"} •{" "}
                {lawyerMockUser.email ?? "advokat@example.com"}
              </Text>

              {/* Action buttons: Розпочати чат, Написати на email, Зателефонувати */}
              <HStack space="xs" style={styles.actionButtonsRow}>
                <Button
                  size="xs"
                  action="primary"
                  style={styles.flex1}
                  onPress={() => {
                    if (onOpenChat) {
                      onOpenChat();
                    } else {
                      Alert.alert("Чат", "Перехід у розділ повідомлень");
                    }
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <ChatIcon size={14} color="#FFFFFF" />
                    <ButtonText>Чат</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() =>
                    Linking.openURL(
                      `mailto:${lawyerMockUser.email ?? "advokat@example.com"}`,
                    ).catch(() =>
                      Alert.alert(
                        "Помилка",
                        "Не вдалося відкрити поштовий клієнт",
                      ),
                    )
                  }
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <MailIcon
                      size={14}
                      color={isDark ? "#CBD5E1" : "#334155"}
                    />
                    <ButtonText>Email</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() =>
                    Linking.openURL(
                      `tel:${lawyerMockUser.phone ?? "+380501234567"}`,
                    ).catch(() =>
                      Alert.alert("Помилка", "Не вдалося здійснити дзвінок"),
                    )
                  }
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <PhoneIcon
                      size={14}
                      color={isDark ? "#CBD5E1" : "#334155"}
                    />
                    <ButtonText>Дзвінок</ButtonText>
                  </HStack>
                </Button>
              </HStack>
            </VStack>
          </Card>
        ) : (
          <Card variant="elevated" style={styles.clientSectionCard}>
            <VStack space="sm">
              <HStack>
                <View style={styles.clientIconCircle}>
                  <UserIcon size={20} color="#2563EB" />
                </View>
                <Text size="md" weight="semibold">
                  {currentCase.clientName}
                </Text>
              </HStack>
              <Text size="xs" subtle>
                Тел: {currentCase.clientPhone} • {currentCase.clientEmail}
              </Text>

              {/* Action buttons for lawyer: Чат, Email, Дзвінок */}
              <HStack space="xs" style={styles.actionButtonsRow}>
                <Button
                  size="xs"
                  action="primary"
                  style={styles.flex1}
                  onPress={() => {
                    if (onOpenChat) {
                      onOpenChat();
                    } else {
                      Alert.alert("Чат", "Перехід у розділ повідомлень");
                    }
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <ChatIcon size={14} color="#FFFFFF" />
                    <ButtonText>Чат</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() =>
                    Linking.openURL(`mailto:${currentCase.clientEmail}`).catch(
                      () =>
                        Alert.alert(
                          "Помилка",
                          "Не вдалося відкрити поштовий клієнт",
                        ),
                    )
                  }
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <MailIcon
                      size={14}
                      color={isDark ? "#CBD5E1" : "#334155"}
                    />
                    <ButtonText>Email</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() =>
                    Linking.openURL(`tel:${currentCase.clientPhone}`).catch(
                      () =>
                        Alert.alert("Помилка", "Не вдалося здійснити дзвінок"),
                    )
                  }
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <PhoneIcon
                      size={14}
                      color={isDark ? "#CBD5E1" : "#334155"}
                    />
                    <ButtonText>Дзвінок</ButtonText>
                  </HStack>
                </Button>
              </HStack>
            </VStack>
          </Card>
        )}

        {/* 5. НОТАТКИ ПО СПРАВІ ТА КНОПКА ДОДАТИ НОТАТКУ (Lawyer) */}
        {role === "lawyer" && (
          <Card variant="elevated" style={styles.notesSectionCard}>
            <VStack space="sm">
              <HStack style={styles.justifyBetween}>
                <HStack space="xs" style={styles.alignCenter}>
                  <LockIcon size={16} color="#DC2626" />
                  <Heading size="sm">Особисті нотатки</Heading>
                </HStack>
                <Button
                  size="xs"
                  action="primary"
                  onPress={() => setIsAddNoteOpen(true)}
                >
                  <ButtonText>+ Додати</ButtonText>
                </Button>
              </HStack>

              <VStack space="xs" style={styles.notesStack}>
                {currentCase.notes.length === 0 ? (
                  <Text size="xs" subtle>
                    Особистих нотаток по цій справі ще немає.
                  </Text>
                ) : (
                  currentCase.notes.map((note) => (
                    <Box key={note.id} style={styles.noteItem}>
                      <HStack style={styles.justifyBetween}>
                        <VStack space="2xs" style={styles.flex1}>
                          <Text size="xs" style={styles.noteText}>
                            {note.text}
                          </Text>
                          <Text size="2xs" subtle style={styles.noteDate}>
                            {note.createdAt}
                          </Text>
                        </VStack>

                        <TouchableOpacity
                          onPress={() => handleOpenEditNote(note)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          style={styles.editNoteBtn}
                        >
                          <EditIcon size={14} color="#2563EB" />
                        </TouchableOpacity>
                      </HStack>
                    </Box>
                  ))
                )}
              </VStack>
            </VStack>
          </Card>
        )}

        {/* MODAL: Edit public state */}
        <Modal visible={isEditStateOpen} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
              <Heading size="md" style={styles.mb2}>
                Оновлення стану справи
              </Heading>
              <TextInput
                multiline
                numberOfLines={4}
                value={newStateText}
                onChangeText={setNewStateText}
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  onPress={() => setIsEditStateOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  onPress={handleSavePublicState}
                >
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </View>
          </View>
        </Modal>

        {/* MODAL: Add note */}
        <Modal visible={isAddNoteOpen} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
              <Heading size="md" style={styles.mb2}>
                Нова особиста нотатка
              </Heading>
              <Text size="xs" subtle style={styles.mb2}>
                Видно тільки вам (приховано від клієнта).
              </Text>
              <TextInput
                multiline
                numberOfLines={3}
                placeholder="Введіть текст нотатки..."
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={newNoteText}
                onChangeText={setNewNoteText}
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  onPress={() => setIsAddNoteOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button size="sm" action="primary" onPress={handleAddNote}>
                  <ButtonText>Додати</ButtonText>
                </Button>
              </HStack>
            </View>
          </View>
        </Modal>

        {/* MODAL: Edit note */}
        <Modal visible={Boolean(editingNote)} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
              <Heading size="md" style={styles.mb2}>
                Редагувати нотатку
              </Heading>
              <TextInput
                multiline
                numberOfLines={3}
                placeholder="Текст нотатки..."
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                value={editNoteText}
                onChangeText={setEditNoteText}
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  onPress={() => setEditingNote(null)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button size="sm" action="primary" onPress={handleSaveEditNote}>
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </View>
          </View>
        </Modal>

        {/* MODAL: Propose task */}
        <Modal visible={isProposeTaskOpen} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
              <Heading size="md" style={styles.mb2}>
                Запропонувати задачу адвокату
              </Heading>
              <TextInput
                placeholder="Опишіть дію або документ..."
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                multiline
                numberOfLines={3}
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: inputBg,
                    color: inputColor,
                    borderColor: inputBorder,
                  },
                ]}
              />
              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  onPress={() => setIsProposeTaskOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button size="sm" action="primary" onPress={handleProposeTask}>
                  <ButtonText>Надіслати</ButtonText>
                </Button>
              </HStack>
            </View>
          </View>
        </Modal>
      </ScrollView>
    );
  }

  // DEFAULT VIEW: CASES LIST
  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top action button (Lawyer create case) */}
      {role === "lawyer" && (
        <HStack style={[styles.justifyBetween, styles.mb4]}>
          <Text size="md" subtle weight="semibold">
            Всі справи
          </Text>
          <Button
            size="sm"
            action="primary"
            onPress={() => setIsCreateCaseOpen(true)}
          >
            <HStack space="2xs">
              <PlusIcon size={16} color="#FFFFFF" />
              <ButtonText>Створити справу</ButtonText>
            </HStack>
          </Button>
        </HStack>
      )}

      <VStack space="md">
        {displayCases.map((c) => (
          <TouchableOpacity
            key={c.id}
            onPress={() => setSelectedCase(c)}
            activeOpacity={0.7}
          >
            <Card variant="elevated" style={styles.caseCard}>
              <VStack space="sm">
                <HStack style={styles.justifyBetween}>
                  <Badge action="info">
                    <BadgeText action="info">№ {c.caseNumber}</BadgeText>
                  </Badge>
                  <Badge action="success">
                    <BadgeText action="success">{c.status}</BadgeText>
                  </Badge>
                </HStack>

                <Heading size="md">{c.title}</Heading>

                {role === "lawyer" && (
                  <Text size="xs" weight="medium">
                    Клієнт: {c.clientName}
                  </Text>
                )}

                <Box style={styles.stateSnippet}>
                  <Text
                    size="xs"
                    numberOfLines={2}
                    style={styles.stateSnippetText}
                  >
                    «{c.currentPublicState}»
                  </Text>
                </Box>

                <HStack style={styles.justifyBetween}>
                  <Text size="2xs" subtle>
                    Оновлено: {c.stateUpdatedAt}
                  </Text>
                  <Text size="xs" weight="bold" style={styles.openDetailsLink}>
                    Детальніше →
                  </Text>
                </HStack>
              </VStack>
            </Card>
          </TouchableOpacity>
        ))}
      </VStack>

      {/* MODAL: Create New Case (Lawyer) */}
      <Modal visible={isCreateCaseOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: modalBg }]}>
            <Heading size="md" style={styles.mb2}>
              Створити нову справу
            </Heading>

            <VStack space="sm">
              <VStack space="2xs">
                <Text size="xs" weight="medium">
                  Номер справи:
                </Text>
                <TextInput
                  placeholder="напр. 757/15234/26"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  value={newCaseNumber}
                  onChangeText={setNewCaseNumber}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />
              </VStack>

              <VStack space="2xs">
                <Text size="xs" weight="medium">
                  Назва справи:
                </Text>
                <TextInput
                  placeholder="напр. Стягнення збитків за договором"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  value={newCaseTitle}
                  onChangeText={setNewCaseTitle}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />
              </VStack>

              <VStack space="2xs">
                <Text size="xs" weight="medium">
                  Клієнт (ПІБ):
                </Text>
                <TextInput
                  placeholder="ПІБ клієнта або назва компанії"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  value={newCaseClientName}
                  onChangeText={setNewCaseClientName}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />
              </VStack>
            </VStack>

            <HStack space="sm" style={styles.modalButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                onPress={() => setIsCreateCaseOpen(false)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button size="sm" action="primary" onPress={handleCreateCase}>
                <ButtonText>Створити</ButtonText>
              </Button>
            </HStack>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  caseButtons: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  caseButtonIcon: {
    padding: 8,
    borderRadius: 100,
    backgroundColor: "#ffffff1f",
  },
  justifyBetween: {
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  caseCard: {
    padding: 16,
  },
  stateSnippet: {
    backgroundColor: "#3B82F615",
    padding: 10,
    borderRadius: 8,
    marginVertical: 4,
  },
  stateSnippetText: {
    lineHeight: 18,
  },
  openDetailsLink: {
    color: "#2563EB",
  },
  backButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
  },
  caseHeaderSection: {
    marginTop: 14,
    marginBottom: 12,
  },
  caseNumberText: {
    color: "#5675a8",
  },
  stateCard: {
    // borderLeftWidth: 4,
    // borderLeftColor: "#16A34A",
    // padding: 14,
    marginBottom: 14,
    // backgroundColor: "#16A34A20",
    // borderColor: "#16A34A",
    // borderWidth: 1,
  },
  stateText: {
    lineHeight: 22,
    fontWeight: "500",
  },
  sectionButtonsRow: {
    width: "100%",
    marginBottom: 12,
  },
  sectionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 8,
  },
  itemCountBadge: {
    backgroundColor: "#e2e8f018",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  itemCountText: {
    color: "#89a1c7",
  },
  activeSectionContainer: {
    marginBottom: 14,
  },
  docRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#CBD5E150",
  },
  hearingBox: {
    padding: 10,
    backgroundColor: "#3B82F610",
    borderRadius: 8,
    marginVertical: 4,
  },
  invoiceBox: {
    padding: 10,
    borderWidth: 1,
    borderColor: "#CBD5E150",
    borderRadius: 8,
    marginVertical: 4,
  },
  taskBox: {
    padding: 10,
    borderWidth: 1,
    borderColor: "#CBD5E150",
    borderRadius: 8,
    marginVertical: 4,
  },
  clientSectionCard: {
    padding: 14,
    marginBottom: 14,
  },
  clientIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#2563EB20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 0,
  },
  notesSectionCard: {
    padding: 14,
    backgroundColor: "#FEF2F215",
    borderWidth: 1,
    borderColor: "#EF444440",
  },
  notesStack: {
    marginTop: 6,
  },
  noteItem: {
    backgroundColor: "#FFFFFF10",
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#EF4444",
    marginVertical: 4,
  },
  noteText: {
    lineHeight: 18,
  },
  noteDate: {
    marginTop: 4,
  },
  subScreenCard: {
    padding: 16,
    marginTop: 8,
  },
  itemCard: {
    padding: 16,
    width: "100%",
  },
  editNoteBtn: {
    padding: 6,
    marginLeft: 8,
    alignSelf: "center",
  },
  actionButtonsRow: {
    marginTop: 8,
    width: "100%",
  },
  alignCenter: {
    alignItems: "center",
    gap: 6,
    justifyContent: "space-between",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "100%",
    maxWidth: 480,
    borderRadius: 16,
    padding: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
  },
  modalButtons: {
    marginTop: 16,
    justifyContent: "flex-end",
  },
  mb2: {
    marginBottom: 8,
  },
  mb4: {
    marginBottom: 16,
  },
  mt1: {
    marginTop: 4,
  },
  mt2: {
    marginTop: 8,
  },
  flex1: {
    flex: 1,
  },
  taskStackHeader: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  assignedPerson: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
    justifyContent: "space-between",
    paddingBottom: 10,
  },
  subHeading: {
    paddingBottom: 8,
  },
});
