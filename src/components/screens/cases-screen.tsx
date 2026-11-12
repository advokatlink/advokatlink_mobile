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
  ChevronDownIcon,
  ChevronUpIcon,
  EditIcon,
  FileTextIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  ReceiptIcon,
  SearchIcon,
  UserIcon,
  XIcon,
} from "@/components/ui/icons";
import {
  getLocalTodayStr,
  TASK_FILTERS,
  TaskCardItem,
  TaskFilter,
} from "@/components/screens/tasks-screen";
import { useAppData } from "@/context/app-data-context";
import { lawyerMockUser, useRole } from "@/context/role-context";
import {
  CaseItem,
  HearingItem,
  InvoiceItem,
  InvoiceStatus,
  TaskItem,
} from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type CaseSectionTab = "docs" | "hearings" | "invoices" | "tasks";

export interface CaseNavState {
  caseId: string | null;
  caseTitle: string | null;
  caseNumber: string | null;
  subScreen: CaseSectionTab | null;
  detailType?: "hearing" | "invoice" | "task" | null;
  formTitle?: string | null;
}

interface CasesScreenProps {
  onOpenChat?: (clientId: string, caseId: string) => void;
  initialSelectedCaseId?: string | null;
  onCaseNavChange?: (nav: CaseNavState) => void;
  activeCaseNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

export function CasesScreen({
  onOpenChat,
  initialSelectedCaseId,
  onCaseNavChange,
  activeCaseNavRef,
  headerActionRef,
}: CasesScreenProps) {
  const {
    cases,
    updateCase,
    updateCasePublicState,
    addNoteToCase,
    updateNoteInCase,
    addCase,
    addHearingToCase,
    proposeTask,
    approveTask,
    updateTaskInCase,
    invoices,
    createInvoice,
    updateInvoice,
    markInvoicePaid,
    cancelInvoice,
  } = useAppData();
  const { role } = useRole();
  const { colorMode } = useGluestack();
  const isDark = colorMode === "dark";

  // Filter cases for client vs lawyer
  const displayCases =
    role === "client"
      ? cases.filter((c) => c.clientId === "client-kovalenko")
      : cases;

  // Selected case state
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(() => {
    if (initialSelectedCaseId) {
      return cases.find((c) => c.id === initialSelectedCaseId) ?? null;
    }
    return null;
  });

  const [activeCaseSubScreen, setActiveCaseSubScreen] =
    useState<CaseSectionTab | null>(null);

  // Selected Hearing for Detail Screen
  const [selectedHearing, setSelectedHearing] = useState<HearingItem | null>(
    null
  );

  // Selected Invoice for Detail Screen
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(
    null
  );

  // Selected Task for Detail Screen (inside Case -> Tasks)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Top header filter and search bar state (Cases list)
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isCaseSearchOpen, setIsCaseSearchOpen] = useState(false);
  const [caseStatusFilter, setCaseStatusFilter] = useState<string>("Всі");
  const [caseSearchQuery, setCaseSearchQuery] = useState("");

  // Invoices subscreen filter and search bar state
  const [isInvoiceFilterPanelOpen, setIsInvoiceFilterPanelOpen] =
    useState(false);
  const [isInvoiceSearchOpen, setIsInvoiceSearchOpen] = useState(false);
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>("Всі");
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");

  // Tasks subscreen filter and search bar state (matches TasksScreen)
  const [isCaseTaskFilterPanelOpen, setIsCaseTaskFilterPanelOpen] =
    useState(false);
  const [isCaseTaskSearchOpen, setIsCaseTaskSearchOpen] = useState(false);
  const [caseTaskFilter, setCaseTaskFilter] = useState<TaskFilter>("Актуальні");
  const [caseTaskSearchQuery, setCaseTaskSearchQuery] = useState("");

  // Form screens state (instead of Modal popups)
  // Form: Create Case
  const [isCreateCaseOpen, setIsCreateCaseOpen] = useState(false);
  const [newCaseNumber, setNewCaseNumber] = useState("");
  const [newCaseTitle, setNewCaseTitle] = useState("");
  const [newCaseType, setNewCaseType] = useState<
    "Цивільна" | "Господарська" | "Кримінальна" | "Адміністративна"
  >("Цивільна");
  const [newCaseClientName, setNewCaseClientName] = useState("");

  // Form: Edit Case
  const [isEditCaseOpen, setIsEditCaseOpen] = useState(false);
  const [editCaseNumber, setEditCaseNumber] = useState("");
  const [editCaseTitle, setEditCaseTitle] = useState("");
  const [editCaseStatus, setEditCaseStatus] = useState<
    "В провадженні" | "Зупинено" | "Завершено"
  >("В провадженні");

  // Form: Edit Public State
  const [isEditStateOpen, setIsEditStateOpen] = useState(false);
  const [newStateText, setNewStateText] = useState("");

  // Form: Add Note
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [newNoteText, setNewNoteText] = useState("");

  // Form: Edit Note
  const [editingNote, setEditingNote] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const [editNoteText, setEditNoteText] = useState("");

  // Form: Add / Propose Task in Case
  const [isProposeTaskOpen, setIsProposeTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("2026-11-20");

  // Form: Edit Task in Case
  const [isEditTaskOpen, setIsEditTaskOpen] = useState(false);
  const [editTaskTitle, setEditTaskTitle] = useState("");
  const [editTaskDueDate, setEditTaskDueDate] = useState("");
  const [editTaskStatus, setEditTaskStatus] = useState<
    "В процесі" | "Очікує погодження" | "Виконано"
  >("В процесі");

  // Form: Add Hearing
  const [isAddHearingOpen, setIsAddHearingOpen] = useState(false);
  const [newHearingType, setNewHearingType] = useState(
    "Розгляд справи по суті"
  );
  const [newHearingDate, setNewHearingDate] = useState("2026-11-25");
  const [newHearingTime, setNewHearingTime] = useState("10:00 - 11:30");
  const [newHearingCourt, setNewHearingCourt] = useState("");
  const [newHearingAddress, setNewHearingAddress] = useState("");
  const [newHearingRoom, setNewHearingRoom] = useState("");
  const [newHearingJudge, setNewHearingJudge] = useState("");
  const [newHearingFormat, setNewHearingFormat] = useState<
    "Очно" | "В режимі ВКЗ"
  >("Очно");
  const [newHearingVkzUrl, setNewHearingVkzUrl] = useState("");

  // Form: Create Invoice
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [newInvoiceNumber, setNewInvoiceNumber] = useState("");
  const [newInvoiceAmount, setNewInvoiceAmount] = useState("12000");
  const [newInvoiceService, setNewInvoiceService] = useState(
    "Представництво інтересів у суді"
  );
  const [newInvoiceDueDate, setNewInvoiceDueDate] = useState("2026-12-01");

  // Form: Edit Invoice
  const [isEditInvoiceOpen, setIsEditInvoiceOpen] = useState(false);
  const [editInvoiceNumber, setEditInvoiceNumber] = useState("");
  const [editInvoiceAmount, setEditInvoiceAmount] = useState("");
  const [editInvoiceService, setEditInvoiceService] = useState("");
  const [editInvoiceDueDate, setEditInvoiceDueDate] = useState("");
  const [editInvoiceStatus, setEditInvoiceStatus] =
    useState<InvoiceStatus>("Виставлено");

  const handleOpenEditCase = useCallback((c: CaseItem) => {
    setEditCaseNumber(c.caseNumber);
    setEditCaseTitle(c.title);
    setEditCaseStatus(c.status);
    setIsEditCaseOpen(true);
  }, []);

  const handleOpenEditInvoice = useCallback((inv: InvoiceItem) => {
    setEditInvoiceNumber(inv.number);
    setEditInvoiceAmount(String(inv.amount));
    setEditInvoiceService(inv.serviceTitle);
    setEditInvoiceDueDate(inv.dueDate);
    setEditInvoiceStatus(inv.status);
    setIsEditInvoiceOpen(true);
  }, []);

  const handleOpenEditTask = useCallback((t: TaskItem) => {
    setEditTaskTitle(t.title);
    setEditTaskDueDate(t.dueDate);
    setEditTaskStatus(t.status);
    setIsEditTaskOpen(true);
  }, []);

  // Compute active form title if a full-screen form is open
  let activeFormTitle: string | null = null;
  if (isCreateCaseOpen) {
    activeFormTitle = "Нова справа";
  } else if (isEditCaseOpen) {
    activeFormTitle = "Редагувати справу";
  } else if (isEditStateOpen) {
    activeFormTitle = "Оновити стан справи";
  } else if (isAddNoteOpen) {
    activeFormTitle = "Нова нотатка";
  } else if (editingNote) {
    activeFormTitle = "Редагувати нотатку";
  } else if (isAddHearingOpen) {
    activeFormTitle = "Нове засідання";
  } else if (isCreateInvoiceOpen) {
    activeFormTitle = "Новий рахунок";
  } else if (isEditInvoiceOpen) {
    activeFormTitle = "Редагувати рахунок";
  } else if (isProposeTaskOpen) {
    activeFormTitle =
      role === "lawyer" ? "Нова задача" : "Запропонувати задачу";
  } else if (isEditTaskOpen) {
    activeFormTitle = "Редагувати задачу";
  }

  // Notify parent of nav state change
  useEffect(() => {
    if (onCaseNavChange) {
      let detailType: "hearing" | "invoice" | "task" | null = null;
      if (selectedHearing) {
        detailType = "hearing";
      } else if (selectedInvoice) {
        detailType = "invoice";
      } else if (selectedTaskId) {
        detailType = "task";
      }
      onCaseNavChange({
        caseId: selectedCase ? selectedCase.id : null,
        caseTitle: selectedCase ? selectedCase.title : null,
        caseNumber: selectedCase ? selectedCase.caseNumber : null,
        subScreen: activeCaseSubScreen,
        detailType,
        formTitle: activeFormTitle,
      });
    }
  }, [
    selectedCase,
    activeCaseSubScreen,
    selectedHearing,
    selectedInvoice,
    selectedTaskId,
    activeFormTitle,
    onCaseNavChange,
  ]);

  // Provide back handler to parent
  useEffect(() => {
    if (activeCaseNavRef) {
      activeCaseNavRef.current = () => {
        if (isCreateCaseOpen) {
          setIsCreateCaseOpen(false);
          return true;
        }
        if (isEditCaseOpen) {
          setIsEditCaseOpen(false);
          return true;
        }
        if (isEditStateOpen) {
          setIsEditStateOpen(false);
          return true;
        }
        if (isAddNoteOpen) {
          setIsAddNoteOpen(false);
          return true;
        }
        if (editingNote) {
          setEditingNote(null);
          return true;
        }
        if (isAddHearingOpen) {
          setIsAddHearingOpen(false);
          return true;
        }
        if (isCreateInvoiceOpen) {
          setIsCreateInvoiceOpen(false);
          return true;
        }
        if (isEditInvoiceOpen) {
          setIsEditInvoiceOpen(false);
          return true;
        }
        if (isProposeTaskOpen) {
          setIsProposeTaskOpen(false);
          return true;
        }
        if (isEditTaskOpen) {
          setIsEditTaskOpen(false);
          return true;
        }
        if (selectedHearing) {
          setSelectedHearing(null);
          return true;
        }
        if (selectedInvoice) {
          setSelectedInvoice(null);
          return true;
        }
        if (selectedTaskId) {
          setSelectedTaskId(null);
          return true;
        }
        if (activeCaseSubScreen) {
          setActiveCaseSubScreen(null);
          return true;
        }
        if (selectedCase) {
          setSelectedCase(null);
          return true;
        }
        return false;
      };
    }
  }, [
    isCreateCaseOpen,
    isEditCaseOpen,
    isEditStateOpen,
    isAddNoteOpen,
    editingNote,
    isAddHearingOpen,
    isCreateInvoiceOpen,
    isEditInvoiceOpen,
    isProposeTaskOpen,
    isEditTaskOpen,
    selectedHearing,
    selectedInvoice,
    selectedTaskId,
    activeCaseSubScreen,
    selectedCase,
    activeCaseNavRef,
  ]);

  // Provide contextual right header button handler to parent
  useEffect(() => {
    if (!headerActionRef) return;

    if (activeFormTitle) {
      headerActionRef.current = null;
      return;
    }

    if (!selectedCase) {
      // Cases list -> Add case
      headerActionRef.current = () => setIsCreateCaseOpen(true);
      return;
    }

    const currentCase =
      cases.find((c) => c.id === selectedCase.id) ?? selectedCase;

    if (!activeCaseSubScreen) {
      // Case detail -> Edit case
      headerActionRef.current = () => handleOpenEditCase(currentCase);
      return;
    }

    if (activeCaseSubScreen === "hearings") {
      if (selectedHearing) {
        headerActionRef.current = null;
      } else {
        headerActionRef.current = () => setIsAddHearingOpen(true);
      }
      return;
    }

    if (activeCaseSubScreen === "invoices") {
      if (selectedInvoice) {
        const currentInv =
          invoices.find((i) => i.id === selectedInvoice.id) ?? selectedInvoice;
        headerActionRef.current = () => handleOpenEditInvoice(currentInv);
      } else {
        headerActionRef.current = () => setIsCreateInvoiceOpen(true);
      }
      return;
    }

    if (activeCaseSubScreen === "tasks") {
      if (selectedTaskId) {
        const currentTask = currentCase.tasks.find(
          (t) => t.id === selectedTaskId
        );
        if (currentTask) {
          headerActionRef.current = () => handleOpenEditTask(currentTask);
        } else {
          headerActionRef.current = null;
        }
      } else {
        headerActionRef.current = () => setIsProposeTaskOpen(true);
      }
      return;
    }

    headerActionRef.current = null;
  }, [
    headerActionRef,
    activeFormTitle,
    selectedCase,
    activeCaseSubScreen,
    selectedHearing,
    selectedInvoice,
    selectedTaskId,
    cases,
    invoices,
    handleOpenEditCase,
    handleOpenEditInvoice,
    handleOpenEditTask,
  ]);

  const handleSaveEditCase = () => {
    if (!selectedCase || !editCaseTitle.trim() || !editCaseNumber.trim()) {
      Alert.alert("Помилка", "Заповніть назву та номер справи.");
      return;
    }
    updateCase(selectedCase.id, {
      title: editCaseTitle.trim(),
      caseNumber: editCaseNumber.trim(),
      status: editCaseStatus,
    });
    setSelectedCase((prev) =>
      prev
        ? {
            ...prev,
            title: editCaseTitle.trim(),
            caseNumber: editCaseNumber.trim(),
            status: editCaseStatus,
          }
        : null
    );
    setIsEditCaseOpen(false);
    Alert.alert("Оновлено", "Дані справи успішно змінено!");
  };

  const handleCreateCase = () => {
    if (
      !newCaseNumber.trim() ||
      !newCaseTitle.trim() ||
      !newCaseClientName.trim()
    ) {
      Alert.alert(
        "Помилка",
        "Будь ласка, заповніть номер справи, назву та клієнта."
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
      prev ? { ...prev, currentPublicState: newStateText.trim() } : null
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
    if (!selectedCase || !newTaskTitle.trim()) {
      Alert.alert("Помилка", "Введіть опис задачі.");
      return;
    }
    proposeTask(
      selectedCase.id,
      newTaskTitle.trim(),
      newTaskDueDate.trim() || undefined
    );
    setIsProposeTaskOpen(false);
    setNewTaskTitle("");
    Alert.alert(
      "Збережено",
      role === "lawyer"
        ? "Задачу додано до справи!"
        : "Вашу задачу надіслано адвокату на розгляд!"
    );
  };

  const handleSaveEditTaskInCase = () => {
    if (!selectedCase || !selectedTaskId || !editTaskTitle.trim()) {
      Alert.alert("Помилка", "Введіть опис задачі.");
      return;
    }
    updateTaskInCase(selectedCase.id, selectedTaskId, {
      title: editTaskTitle.trim(),
      dueDate: editTaskDueDate.trim() || "2026-11-20",
      status: editTaskStatus,
    });
    setIsEditTaskOpen(false);
    Alert.alert("Оновлено", "Задачу успішно відредаговано!");
  };

  const handleAddHearing = () => {
    if (!selectedCase || !newHearingCourt.trim() || !newHearingDate.trim()) {
      Alert.alert("Помилка", "Вкажіть назву суду та дату засідання.");
      return;
    }
    addHearingToCase(selectedCase.id, {
      hearingType: newHearingType.trim(),
      date: newHearingDate.trim(),
      time: newHearingTime.trim(),
      court: newHearingCourt.trim(),
      address: newHearingAddress.trim() || undefined,
      room: newHearingRoom.trim() || "Зал судових засідань",
      judge: newHearingJudge.trim() || undefined,
      format: newHearingFormat,
      videoConferenceUrl:
        newHearingFormat === "В режимі ВКЗ"
          ? newHearingVkzUrl.trim()
          : undefined,
      status: "Заплановано",
    });
    setIsAddHearingOpen(false);
    setNewHearingCourt("");
    setNewHearingAddress("");
    setNewHearingRoom("");
    setNewHearingJudge("");
    setNewHearingVkzUrl("");
    Alert.alert("Успіх", "Засідання успішно призначено та збережено!");
  };

  const handleSyncToCalendar = () => {
    if (!selectedCase) return;
    const hearingsCount = selectedCase.hearings.length;
    if (hearingsCount === 0) {
      Alert.alert("Календар", "У цій справі ще немає засідань для експорту.");
      return;
    }
    Alert.alert(
      "Синхронізація з календарем",
      `Розклад (${hearingsCount} засідань) справи № ${selectedCase.caseNumber} успішно експортовано в системний календар телефону!`
    );
  };

  const handleCreateInvoiceSubmit = () => {
    if (!selectedCase) return;
    const num = parseFloat(newInvoiceAmount);
    if (!num || num <= 0) {
      Alert.alert("Помилка", "Вкажіть коректну суму.");
      return;
    }
    createInvoice({
      caseId: selectedCase.id,
      clientName: selectedCase.clientName,
      amount: num,
      serviceTitle: newInvoiceService.trim() || "Юридичні послуги",
      dueDate: newInvoiceDueDate.trim() || undefined,
      number: newInvoiceNumber.trim() || undefined,
      status: "Виставлено",
    });
    setIsCreateInvoiceOpen(false);
    setNewInvoiceAmount("12000");
    setNewInvoiceNumber("");
    Alert.alert("Створено", "Новий рахунок успішно виставлено!");
  };

  const handleSaveEditInvoice = () => {
    if (!selectedInvoice) return;
    const num = parseFloat(editInvoiceAmount);
    if (!num || num <= 0) {
      Alert.alert("Помилка", "Вкажіть коректну суму.");
      return;
    }
    updateInvoice(selectedInvoice.id, {
      number: editInvoiceNumber.trim(),
      amount: num,
      serviceTitle: editInvoiceService.trim(),
      dueDate: editInvoiceDueDate.trim(),
      status: editInvoiceStatus,
    });
    setSelectedInvoice((prev) =>
      prev
        ? {
            ...prev,
            number: editInvoiceNumber.trim(),
            amount: num,
            serviceTitle: editInvoiceService.trim(),
            dueDate: editInvoiceDueDate.trim(),
            status: editInvoiceStatus,
          }
        : null
    );
    setIsEditInvoiceOpen(false);
    Alert.alert("Оновлено", "Рахунок успішно відредаговано!");
  };

  // Helper colors
  const inputBg = isDark ? "#0F172A" : "#F1F5F9";
  const inputColor = isDark ? "#F8FAFC" : "#0F172A";
  const inputBorder = isDark ? "#334155" : "#CBD5E1";
  const sectionBtnBg = isDark ? "#1E293B" : "#FFFFFF";
  const sectionBtnBorder = isDark ? "#334155" : "#E2E8F0";

  // ============================================================================
  // SEPARATE FULL-SCREEN FORM VIEWS (Replacing all Modals)
  // ============================================================================

  // FORM 1: Create New Case
  if (isCreateCaseOpen) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Card variant="elevated" style={styles.detailCard}>
          <VStack space="md">
            <Heading size="md">Створити нову справу</Heading>

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Номер справи (судовий індекс)
              </Text>
              <TextInput
                placeholder="напр. 757/12345/26"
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

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Назва справи / Суть спору
              </Text>
              <TextInput
                placeholder="напр. Стягнення заборгованості за договором..."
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

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                ПІБ Клієнта / Компанія
              </Text>
              <TextInput
                placeholder="напр. ТОВ «Альфа» (Петренко П.В.)"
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

            <VStack space="xs">
              <Text size="xs" subtle weight="semibold">
                Категорія справи
              </Text>
              <HStack space="xs" style={{ flexWrap: "wrap", gap: 6 }}>
                {(
                  [
                    "Цивільна",
                    "Господарська",
                    "Кримінальна",
                    "Адміністративна",
                  ] as const
                ).map((type) => {
                  const isSelected = newCaseType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setNewCaseType(type)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? "#1E3A8A"
                              : "#DBEAFE"
                            : inputBg,
                          borderColor: isSelected
                            ? isDark
                              ? "#3B82F6"
                              : "#2563EB"
                            : inputBorder,
                        },
                      ]}
                    >
                      <Text
                        size="xs"
                        weight={isSelected ? "bold" : "normal"}
                        style={{
                          color: isSelected
                            ? isDark
                              ? "#93C5FD"
                              : "#1D4ED8"
                            : isDark
                            ? "#CBD5E1"
                            : "#334155",
                        }}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </HStack>
            </VStack>

            <HStack space="sm" style={styles.modalButtons}>
              <Button
                size="sm"
                variant="outline"
                action="default"
                style={styles.flex1}
                onPress={() => setIsCreateCaseOpen(false)}
              >
                <ButtonText>Скасувати</ButtonText>
              </Button>
              <Button
                size="sm"
                action="primary"
                style={styles.flex1}
                onPress={handleCreateCase}
              >
                <ButtonText>Створити</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </Card>
      </ScrollView>
    );
  }

  // CASE DETAIL VIEW AND ITS SUBSCREENS / FORMS
  if (selectedCase) {
    const currentCase =
      cases.find((c) => c.id === selectedCase.id) ?? selectedCase;
    const caseInvoices = invoices.filter(
      (inv) => inv.caseId === currentCase.id
    );

    // FORM 2: Edit Case
    if (isEditCaseOpen) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Редагувати справу</Heading>

              <VStack space="xs">
                <Text size="xs" subtle weight="medium">
                  Номер справи:
                </Text>
                <TextInput
                  value={editCaseNumber}
                  onChangeText={setEditCaseNumber}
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

              <VStack space="xs">
                <Text size="xs" subtle weight="medium">
                  Назва справи:
                </Text>
                <TextInput
                  value={editCaseTitle}
                  onChangeText={setEditCaseTitle}
                  multiline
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

              <VStack space="xs">
                <Text size="xs" subtle weight="medium">
                  Статус провадження:
                </Text>
                <HStack space="xs">
                  {(["В провадженні", "Зупинено", "Завершено"] as const).map(
                    (st) => (
                      <TouchableOpacity
                        key={st}
                        onPress={() => setEditCaseStatus(st)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor:
                              editCaseStatus === st
                                ? isDark
                                  ? "#1E3A8A"
                                  : "#DBEAFE"
                                : inputBg,
                            borderColor:
                              editCaseStatus === st ? "#2563EB" : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="2xs"
                          weight={editCaseStatus === st ? "bold" : "normal"}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}
                </HStack>
              </VStack>

              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsEditCaseOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleSaveEditCase}
                >
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 3: Edit Public State
    if (isEditStateOpen) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Оновлення стану справи</Heading>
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
                    minHeight: 100,
                    textAlignVertical: "top",
                  },
                ]}
              />
              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsEditStateOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleSavePublicState}
                >
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 4: Add Personal Note
    if (isAddNoteOpen) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Нова особиста нотатка</Heading>
              <Text size="xs" subtle>
                Видно тільки вам (приховано від клієнта).
              </Text>
              <TextInput
                multiline
                numberOfLines={4}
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
                    minHeight: 100,
                    textAlignVertical: "top",
                  },
                ]}
              />
              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsAddNoteOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleAddNote}
                >
                  <ButtonText>Додати</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 5: Edit Personal Note
    if (editingNote) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Редагувати нотатку</Heading>
              <TextInput
                multiline
                numberOfLines={4}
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
                    minHeight: 100,
                    textAlignVertical: "top",
                  },
                ]}
              />
              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setEditingNote(null)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleSaveEditNote}
                >
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 6: Add Hearing
    if (isAddHearingOpen) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Додати судове засідання</Heading>

              <VStack space="sm">
                <Text size="xs" subtle weight="medium">
                  Тип / процесуальний формат:
                </Text>
                <TextInput
                  value={newHearingType}
                  onChangeText={setNewHearingType}
                  placeholder="Розгляд справи по суті / Підготовче"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Дата (РРРР-ММ-ДД):
                </Text>
                <TextInput
                  value={newHearingDate}
                  onChangeText={setNewHearingDate}
                  placeholder="2026-11-25"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Часовий проміжок:
                </Text>
                <TextInput
                  value={newHearingTime}
                  onChangeText={setNewHearingTime}
                  placeholder="10:00 - 11:30"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Назва суду:
                </Text>
                <TextInput
                  value={newHearingCourt}
                  onChangeText={setNewHearingCourt}
                  placeholder="Печерський районний суд м. Києва"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Адреса суду:
                </Text>
                <TextInput
                  value={newHearingAddress}
                  onChangeText={setNewHearingAddress}
                  placeholder="вул. Володимирська, 15"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Зал засідань:
                </Text>
                <TextInput
                  value={newHearingRoom}
                  onChangeText={setNewHearingRoom}
                  placeholder="Зал 14"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Склад суду / Суддя:
                </Text>
                <TextInput
                  value={newHearingJudge}
                  onChangeText={setNewHearingJudge}
                  placeholder="Суддя Вовк С.В."
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Формат:
                </Text>
                <HStack space="xs">
                  {(["Очно", "В режимі ВКЗ"] as const).map((fmt) => (
                    <TouchableOpacity
                      key={fmt}
                      onPress={() => setNewHearingFormat(fmt)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor:
                            newHearingFormat === fmt
                              ? isDark
                                ? "#1E3A8A"
                                : "#DBEAFE"
                              : inputBg,
                          borderColor:
                            newHearingFormat === fmt
                              ? "#2563EB"
                              : inputBorder,
                        },
                      ]}
                    >
                      <Text
                        size="xs"
                        weight={newHearingFormat === fmt ? "bold" : "normal"}
                      >
                        {fmt}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </HStack>

                {newHearingFormat === "В режимі ВКЗ" && (
                  <>
                    <Text size="xs" subtle weight="medium">
                      Посилання на ВКЗ:
                    </Text>
                    <TextInput
                      value={newHearingVkzUrl}
                      onChangeText={setNewHearingVkzUrl}
                      placeholder="https://vkz.court.gov.ua/..."
                      placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                      style={[
                        styles.modalInput,
                        {
                          backgroundColor: inputBg,
                          color: inputColor,
                          borderColor: inputBorder,
                        },
                      ]}
                    />
                  </>
                )}
              </VStack>

              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsAddHearingOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleAddHearing}
                >
                  <ButtonText>Додати</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 7: Create Invoice
    if (isCreateInvoiceOpen) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Створити рахунок по справі</Heading>
              <VStack space="sm">
                <Text size="xs" subtle weight="medium">
                  Номер рахунку (опціонально):
                </Text>
                <TextInput
                  value={newInvoiceNumber}
                  onChangeText={setNewInvoiceNumber}
                  placeholder="INV-2026-0045"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Сума (грн):
                </Text>
                <TextInput
                  value={newInvoiceAmount}
                  onChangeText={setNewInvoiceAmount}
                  keyboardType="numeric"
                  placeholder="12000"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Опис / Послуга:
                </Text>
                <TextInput
                  value={newInvoiceService}
                  onChangeText={setNewInvoiceService}
                  placeholder="Представництво інтересів у суді"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Крайній термін (Due Date):
                </Text>
                <TextInput
                  value={newInvoiceDueDate}
                  onChangeText={setNewInvoiceDueDate}
                  placeholder="2026-12-01"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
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

              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsCreateInvoiceOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleCreateInvoiceSubmit}
                >
                  <ButtonText>Створити</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 8: Edit Invoice
    if (isEditInvoiceOpen && selectedInvoice) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Редагувати рахунок</Heading>
              <VStack space="sm">
                <Text size="xs" subtle weight="medium">
                  Номер рахунку:
                </Text>
                <TextInput
                  value={editInvoiceNumber}
                  onChangeText={setEditInvoiceNumber}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Сума (грн):
                </Text>
                <TextInput
                  value={editInvoiceAmount}
                  onChangeText={setEditInvoiceAmount}
                  keyboardType="numeric"
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Послуга / Опис:
                </Text>
                <TextInput
                  value={editInvoiceService}
                  onChangeText={setEditInvoiceService}
                  multiline
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Крайній термін оплати:
                </Text>
                <TextInput
                  value={editInvoiceDueDate}
                  onChangeText={setEditInvoiceDueDate}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                    },
                  ]}
                />

                <Text size="xs" subtle weight="medium">
                  Статус:
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <HStack space="xs">
                    {(
                      [
                        "Чернетка",
                        "Виставлено",
                        "Сплачено",
                        "Частково сплачено",
                        "Протерміновано",
                        "Скасовано",
                      ] as InvoiceStatus[]
                    ).map((st) => (
                      <TouchableOpacity
                        key={st}
                        onPress={() => setEditInvoiceStatus(st)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor:
                              editInvoiceStatus === st
                                ? isDark
                                  ? "#1E3A8A"
                                  : "#DBEAFE"
                                : inputBg,
                            borderColor:
                              editInvoiceStatus === st
                                ? "#2563EB"
                                : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="2xs"
                          weight={editInvoiceStatus === st ? "bold" : "normal"}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </HStack>
                </ScrollView>
              </VStack>

              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsEditInvoiceOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleSaveEditInvoice}
                >
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 9: Add / Propose Task in Case
    if (isProposeTaskOpen) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">
                {role === "lawyer"
                  ? "Додати задачу у справу"
                  : "Запропонувати задачу адвокату"}
              </Heading>

              <VStack space="xs">
                <Text size="xs" subtle weight="semibold">
                  Опис задачі:
                </Text>
                <TextInput
                  placeholder="Опишіть дію або документ..."
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  multiline
                  numberOfLines={4}
                  value={newTaskTitle}
                  onChangeText={setNewTaskTitle}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                      minHeight: 90,
                      textAlignVertical: "top",
                    },
                  ]}
                />
              </VStack>

              <VStack space="xs">
                <Text size="xs" subtle weight="semibold">
                  Термін виконання (РРРР-ММ-ДД):
                </Text>
                <TextInput
                  placeholder="2026-11-20"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  value={newTaskDueDate}
                  onChangeText={setNewTaskDueDate}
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

              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsProposeTaskOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleProposeTask}
                >
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

    // FORM 10: Edit Task in Case
    if (isEditTaskOpen && selectedTaskId) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Card variant="elevated" style={styles.detailCard}>
            <VStack space="md">
              <Heading size="md">Редагувати задачу</Heading>

              <VStack space="xs">
                <Text size="xs" subtle weight="semibold">
                  Опис задачі:
                </Text>
                <TextInput
                  placeholder="Опис задачі..."
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  multiline
                  numberOfLines={4}
                  value={editTaskTitle}
                  onChangeText={setEditTaskTitle}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: inputBg,
                      color: inputColor,
                      borderColor: inputBorder,
                      minHeight: 90,
                      textAlignVertical: "top",
                    },
                  ]}
                />
              </VStack>

              <VStack space="xs">
                <Text size="xs" subtle weight="semibold">
                  Термін виконання (РРРР-ММ-ДД):
                </Text>
                <TextInput
                  placeholder="2026-11-20"
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  value={editTaskDueDate}
                  onChangeText={setEditTaskDueDate}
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

              <VStack space="xs">
                <Text size="xs" subtle weight="semibold">
                  Статус задачі:
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <HStack space="xs">
                    {(
                      ["В процесі", "Очікує погодження", "Виконано"] as const
                    ).map((st) => {
                      const isSelected = editTaskStatus === st;
                      return (
                        <TouchableOpacity
                          key={st}
                          onPress={() => setEditTaskStatus(st)}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: isSelected
                                ? isDark
                                  ? "#1E3A8A"
                                  : "#DBEAFE"
                                : inputBg,
                              borderColor: isSelected ? "#2563EB" : inputBorder,
                            },
                          ]}
                        >
                          <Text
                            size="xs"
                            weight={isSelected ? "bold" : "normal"}
                          >
                            {st}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </HStack>
                </ScrollView>
              </VStack>

              <HStack space="sm" style={styles.modalButtons}>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => setIsEditTaskOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button
                  size="sm"
                  action="primary"
                  style={styles.flex1}
                  onPress={handleSaveEditTaskInCase}
                >
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </ScrollView>
      );
    }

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
                          "Не вдалося відкрити посилання на Google Drive"
                        )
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

    // SUB-SCREEN: Hearing Detail
    if (selectedHearing) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <VStack space="md">
            <Card variant="elevated" style={styles.detailCard}>
              <VStack space="md">
                <HStack style={styles.justifyBetween}>
                  <Badge
                    action={
                      selectedHearing.status === "Заплановано"
                        ? "info"
                        : selectedHearing.status === "Відбулося"
                        ? "success"
                        : selectedHearing.status === "Перенесено"
                        ? "warning"
                        : "muted"
                    }
                  >
                    <BadgeText
                      action={
                        selectedHearing.status === "Заплановано"
                          ? "info"
                          : selectedHearing.status === "Відбулося"
                          ? "success"
                          : selectedHearing.status === "Перенесено"
                          ? "warning"
                          : "muted"
                      }
                    >
                      {selectedHearing.status}
                    </BadgeText>
                  </Badge>

                  <Badge
                    action={
                      selectedHearing.format === "Очно" ? "muted" : "info"
                    }
                  >
                    <BadgeText
                      action={
                        selectedHearing.format === "Очно" ? "muted" : "info"
                      }
                    >
                      {selectedHearing.format}
                    </BadgeText>
                  </Badge>
                </HStack>

                <VStack space="2xs">
                  <Text size="2xs" subtle weight="semibold">
                    ТИП ЗАСІДАННЯ
                  </Text>
                  <Heading size="md">
                    {selectedHearing.hearingType || "Розгляд справи"}
                  </Heading>
                </VStack>

                <View
                  style={[styles.divider, { backgroundColor: inputBorder }]}
                />

                <VStack space="2xs">
                  <Text size="2xs" subtle weight="semibold">
                    ДАТА ТА ТОЧНИЙ РОЗКЛАД
                  </Text>
                  <Text size="sm" weight="bold">
                    📅 {selectedHearing.date}
                  </Text>
                  <Text
                    size="sm"
                    weight="semibold"
                    style={{ color: "#2563EB" }}
                  >
                    ⏰ {selectedHearing.time}
                  </Text>
                </VStack>

                <View
                  style={[styles.divider, { backgroundColor: inputBorder }]}
                />

                <VStack space="2xs">
                  <Text size="2xs" subtle weight="semibold">
                    ЛОКАЦІЯ ТА СУД
                  </Text>
                  <Text size="sm" weight="semibold">
                    {selectedHearing.court}
                  </Text>
                  {Boolean(selectedHearing.address) && (
                    <Text size="xs" subtle>
                      Адреса: {selectedHearing.address}
                    </Text>
                  )}
                  <Text size="xs" subtle>
                    {selectedHearing.room}
                  </Text>

                  {Boolean(selectedHearing.videoConferenceUrl) && (
                    <Box
                      style={[
                        styles.vkzBox,
                        { backgroundColor: isDark ? "#1E293B" : "#EFF6FF" },
                      ]}
                    >
                      <Text
                        size="xs"
                        weight="semibold"
                        style={{ color: "#2563EB" }}
                      >
                        Відеоконференція (ВКЗ):
                      </Text>
                      <Text size="2xs" subtle numberOfLines={1}>
                        {selectedHearing.videoConferenceUrl}
                      </Text>
                    </Box>
                  )}
                </VStack>

                <View
                  style={[styles.divider, { backgroundColor: inputBorder }]}
                />

                <VStack space="2xs">
                  <Text size="2xs" subtle weight="semibold">
                    СКЛАД СУДУ / ІМ&apos;Я СУДДІ
                  </Text>
                  <Text size="sm" weight="medium">
                    {selectedHearing.judge || "Головуючий суддя уточнюється"}
                  </Text>
                </VStack>

                {/* Single hearing calendar button */}
                <Button
                  size="sm"
                  action="primary"
                  variant="outline"
                  onPress={() => {
                    Alert.alert(
                      "Календар",
                      `Засідання від ${selectedHearing.date} додано в календар!`
                    );
                  }}
                  style={{ marginTop: 8 }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <CalendarIcon size={16} color="#2563EB" />
                    <ButtonText>Занести в календар</ButtonText>
                  </HStack>
                </Button>
              </VStack>
            </Card>
          </VStack>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Hearings List
    if (activeCaseSubScreen === "hearings") {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <VStack space="sm">
            {/* Sync all hearings to calendar button */}
            <HStack space="xs" style={styles.hearingsHeaderActions}>
              <Button
                size="xs"
                variant="outline"
                action="default"
                style={styles.flex1}
                onPress={handleSyncToCalendar}
              >
                <HStack space="2xs" style={styles.alignCenter}>
                  <CalendarIcon
                    size={14}
                    color={isDark ? "#93C5FD" : "#2563EB"}
                  />
                  <ButtonText>Занести в календар</ButtonText>
                </HStack>
              </Button>
            </HStack>

            {currentCase.hearings.length === 0 ? (
              <Card variant="elevated" style={styles.subScreenCard}>
                <Text size="xs" subtle>
                  Засідань наразі не призначено.
                </Text>
              </Card>
            ) : (
              currentCase.hearings.map((h) => (
                <TouchableOpacity
                  key={h.id}
                  activeOpacity={0.7}
                  onPress={() => setSelectedHearing(h)}
                >
                  <Card variant="elevated" style={styles.itemCard}>
                    <VStack space="xs">
                      <HStack space="2xs" style={styles.alignCenter}>
                        <Badge
                          action={
                            h.status === "Заплановано"
                              ? "info"
                              : h.status === "Відбулося"
                              ? "success"
                              : h.status === "Перенесено"
                              ? "warning"
                              : "muted"
                          }
                        >
                          <BadgeText
                            action={
                              h.status === "Заплановано"
                                ? "info"
                                : h.status === "Відбулося"
                                ? "success"
                                : h.status === "Перенесено"
                                ? "warning"
                                : "muted"
                            }
                          >
                            {h.status}
                          </BadgeText>
                        </Badge>
                        <Badge
                          action={h.format === "Очно" ? "muted" : "info"}
                        >
                          <BadgeText
                            action={h.format === "Очно" ? "muted" : "info"}
                          >
                            {h.format}
                          </BadgeText>
                        </Badge>
                      </HStack>

                      <Text size="sm" weight="bold" style={styles.mt1}>
                        {h.hearingType || "Судове засідання"}
                      </Text>

                      <Text
                        size="xs"
                        weight="semibold"
                        style={{ color: "#1D4ED8" }}
                      >
                        {h.date} • {h.time}
                      </Text>

                      <Text size="xs" subtle>
                        {h.court} • {h.room}
                      </Text>

                      {Boolean(h.judge) && (
                        <Text size="2xs" subtle>
                          Склад суду: {h.judge}
                        </Text>
                      )}
                    </VStack>
                  </Card>
                </TouchableOpacity>
              ))
            )}
          </VStack>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Invoice Detail Screen
    if (selectedInvoice) {
      const inv =
        invoices.find((i) => i.id === selectedInvoice.id) ?? selectedInvoice;
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <VStack space="md">
            <Card variant="elevated" style={styles.detailCard}>
              <VStack space="md">
                <HStack style={styles.justifyBetween}>
                  <VStack space="2xs">
                    <Text size="2xs" subtle weight="semibold">
                      НОМЕР РАХУНКУ
                    </Text>
                    <Heading size="lg">{inv.number}</Heading>
                  </VStack>

                  <Badge
                    action={
                      inv.status === "Сплачено"
                        ? "success"
                        : inv.status === "Виставлено"
                        ? "info"
                        : inv.status === "Частково сплачено"
                        ? "warning"
                        : inv.status === "Скасовано"
                        ? "muted"
                        : "error"
                    }
                  >
                    <BadgeText
                      action={
                        inv.status === "Сплачено"
                          ? "success"
                          : inv.status === "Виставлено"
                          ? "info"
                          : inv.status === "Частково сплачено"
                          ? "warning"
                          : inv.status === "Скасовано"
                          ? "muted"
                          : "error"
                      }
                    >
                      {inv.status}
                    </BadgeText>
                  </Badge>
                </HStack>

                <View
                  style={[styles.divider, { backgroundColor: inputBorder }]}
                />

                <VStack space="2xs">
                  <Text size="2xs" subtle weight="semibold">
                    СУМА ДО ОПЛАТИ
                  </Text>
                  <Heading size="xl" style={{ color: "#2563EB" }}>
                    {inv.amount.toLocaleString()} грн
                  </Heading>
                </VStack>

                <View
                  style={[styles.divider, { backgroundColor: inputBorder }]}
                />

                <VStack space="2xs">
                  <Text size="2xs" subtle weight="semibold">
                    ОПИС / ПЕРЕЛІК ПОСЛУГ
                  </Text>
                  <Text size="sm" weight="medium">
                    {inv.serviceTitle}
                  </Text>
                </VStack>

                <View
                  style={[styles.divider, { backgroundColor: inputBorder }]}
                />

                <HStack style={styles.justifyBetween}>
                  <VStack space="2xs">
                    <Text size="2xs" subtle weight="semibold">
                      ДАТА ФОРМУВАННЯ
                    </Text>
                    <Text size="xs">{inv.date}</Text>
                  </VStack>
                  <VStack space="2xs" style={styles.alignEnd}>
                    <Text size="2xs" subtle weight="semibold">
                      ГРАНИЧНИЙ ТЕРМІН (DUE DATE)
                    </Text>
                    <Text size="xs" weight="bold" style={{ color: "#EF4444" }}>
                      {inv.dueDate}
                    </Text>
                  </VStack>
                </HStack>

                <View
                  style={[styles.divider, { backgroundColor: inputBorder }]}
                />

                <VStack space="xs">
                  <Text size="2xs" subtle weight="semibold">
                    ПРИВ&apos;ЯЗКА ДО СПРАВИ ТА КЛІЄНТА
                  </Text>
                  <Text size="xs" weight="semibold">
                    {inv.caseTitle || `Справа № ${currentCase.caseNumber}`}
                  </Text>
                  <Text size="xs" subtle>
                    Клієнт: {inv.clientName || currentCase.clientName}
                  </Text>
                </VStack>

                {Boolean(inv.iban) && (
                  <Box
                    style={[
                      styles.vkzBox,
                      { backgroundColor: isDark ? "#1E293B" : "#F8FAFC" },
                    ]}
                  >
                    <Text size="2xs" subtle weight="semibold">
                      РЕКВІЗИТИ (IBAN):
                    </Text>
                    <Text size="xs" weight="bold">
                      {inv.iban}
                    </Text>
                    <Text size="2xs" subtle>
                      Призначення: Оплата правової допомоги згідно рахунку{" "}
                      {inv.number}
                    </Text>
                  </Box>
                )}
              </VStack>
            </Card>

            {/* Horizontal section below card: "Встановити оплачено" and "Скасувати" */}
            <HStack space="sm">
              {inv.status !== "Сплачено" && (
                <Button
                  size="sm"
                  action="positive"
                  style={styles.flex1}
                  onPress={() => {
                    markInvoicePaid(inv.id);
                    Alert.alert(
                      "Успіх",
                      "Рахунок відзначено як «Сплачено»!"
                    );
                  }}
                >
                  <ButtonText>Встановити оплачено</ButtonText>
                </Button>
              )}

              {inv.status !== "Скасовано" && (
                <Button
                  size="sm"
                  variant="outline"
                  action="negative"
                  style={styles.flex1}
                  onPress={() => {
                    cancelInvoice(inv.id);
                    Alert.alert(
                      "Скасовано",
                      "Рахунок переведено у статус скасованих."
                    );
                  }}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
              )}
            </HStack>
          </VStack>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Invoices List in Case (with new sliding search + circular button)
    if (activeCaseSubScreen === "invoices") {
      const filteredCaseInvoices = caseInvoices.filter((inv) => {
        if (
          invoiceStatusFilter !== "Всі" &&
          inv.status !== invoiceStatusFilter
        ) {
          return false;
        }
        if (invoiceSearchQuery.trim()) {
          const q = invoiceSearchQuery.toLowerCase();
          const matchNum = inv.number.toLowerCase().includes(q);
          const matchService = inv.serviceTitle.toLowerCase().includes(q);
          const matchAmount = String(inv.amount).includes(q);
          if (!matchNum && !matchService && !matchAmount) return false;
        }
        return true;
      });

      return (
        <ScrollView contentContainerStyle={styles.container}>
          <VStack space="sm">
            {/* Top Bar: Left = Status Dropdown OR Sliding Search Field; Right = Circular Search / X Button */}
            <HStack space="xs" style={styles.justifyBetween}>
              {isInvoiceSearchOpen ? (
                <HStack
                  space="xs"
                  style={[
                    styles.slidingSearchBar,
                    {
                      backgroundColor: isDark ? "#1E293B" : "#F1F5F9",
                      borderColor: "#2563EB",
                    },
                  ]}
                >
                  <SearchIcon
                    size={16}
                    color={isDark ? "#94A3B8" : "#64748B"}
                  />
                  <TextInput
                    autoFocus
                    placeholder="Пошук за номером чи послугою..."
                    placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                    value={invoiceSearchQuery}
                    onChangeText={setInvoiceSearchQuery}
                    style={[styles.searchInput, { color: inputColor }]}
                  />
                </HStack>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() =>
                    setIsInvoiceFilterPanelOpen(!isInvoiceFilterPanelOpen)
                  }
                  style={styles.filterExpandBtn}
                >
                  <HStack space="xs" style={styles.alignCenter}>
                    <Text size="xs" weight="bold">
                      {invoiceStatusFilter === "Всі"
                        ? `Всі рахунки (${caseInvoices.length})`
                        : `${invoiceStatusFilter} (${filteredCaseInvoices.length})`}
                    </Text>
                    {isInvoiceFilterPanelOpen ? (
                      <ChevronUpIcon
                        size={16}
                        color={isDark ? "#94A3B8" : "#64748B"}
                      />
                    ) : (
                      <ChevronDownIcon
                        size={16}
                        color={isDark ? "#94A3B8" : "#64748B"}
                      />
                    )}
                  </HStack>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  if (isInvoiceSearchOpen) {
                    setInvoiceSearchQuery("");
                    setIsInvoiceSearchOpen(false);
                  } else {
                    setIsInvoiceSearchOpen(true);
                  }
                }}
                style={[
                  styles.circleSearchBtn,
                  {
                    backgroundColor: isInvoiceSearchOpen
                      ? isDark
                        ? "#334155"
                        : "#E2E8F0"
                      : isDark
                      ? "#1E293B"
                      : "#F1F5F9",
                    borderColor: inputBorder,
                  },
                ]}
              >
                {isInvoiceSearchOpen ? (
                  <XIcon size={18} color={isDark ? "#F8FAFC" : "#0F172A"} />
                ) : (
                  <SearchIcon
                    size={18}
                    color={isDark ? "#94A3B8" : "#475569"}
                  />
                )}
              </TouchableOpacity>
            </HStack>

            {/* Expandable status filter chips (no search bar inside) */}
            {isInvoiceFilterPanelOpen && (
              <View style={styles.filterPanelCard}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <HStack space="xs">
                    {(
                      [
                        "Всі",
                        "Виставлено",
                        "Сплачено",
                        "Частково сплачено",
                        "Чернетка",
                        "Скасовано",
                      ] as const
                    ).map((st) => {
                      const isActive = invoiceStatusFilter === st;
                      return (
                        <TouchableOpacity
                          key={st}
                          onPress={() => setInvoiceStatusFilter(st)}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: isActive
                                ? isDark
                                  ? "#1E3A8A"
                                  : "#DBEAFE"
                                : inputBg,
                              borderColor: isActive ? "#2563EB" : inputBorder,
                            },
                          ]}
                        >
                          <Text
                            size="xs"
                            weight={isActive ? "bold" : "normal"}
                          >
                            {st}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </HStack>
                </ScrollView>
              </View>
            )}

            {filteredCaseInvoices.length === 0 ? (
              <Card variant="elevated" style={styles.subScreenCard}>
                <Text size="xs" subtle>
                  Рахунків за цими критеріями не знайдено.
                </Text>
              </Card>
            ) : (
              filteredCaseInvoices.map((inv) => (
                <TouchableOpacity
                  key={inv.id}
                  activeOpacity={0.7}
                  onPress={() => setSelectedInvoice(inv)}
                >
                  <Card variant="elevated" style={styles.itemCard}>
                    <VStack space="xs">
                      <HStack>
                        <Badge
                          action={
                            inv.status === "Сплачено"
                              ? "success"
                              : inv.status === "Виставлено"
                              ? "info"
                              : inv.status === "Частково сплачено"
                              ? "warning"
                              : inv.status === "Скасовано"
                              ? "muted"
                              : "error"
                          }
                        >
                          <BadgeText
                            action={
                              inv.status === "Сплачено"
                                ? "success"
                                : inv.status === "Виставлено"
                                ? "info"
                                : inv.status === "Частково сплачено"
                                ? "warning"
                                : inv.status === "Скасовано"
                                ? "muted"
                                : "error"
                            }
                          >
                            {inv.status}
                          </BadgeText>
                        </Badge>
                      </HStack>

                      <VStack space="2xs" style={styles.mt1}>
                        <Text size="xs" weight="bold">
                          Рахунок № {inv.number}
                        </Text>
                        <Text size="2xs" subtle>
                          {inv.serviceTitle}
                        </Text>
                      </VStack>

                      <Text size="sm" weight="bold" style={styles.mt1}>
                        {inv.amount.toLocaleString()} грн
                      </Text>
                    </VStack>
                  </Card>
                </TouchableOpacity>
              ))
            )}
          </VStack>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Task Detail inside Case
    if (activeCaseSubScreen === "tasks" && selectedTaskId) {
      const taskItem = currentCase.tasks.find((t) => t.id === selectedTaskId);
      if (taskItem) {
        return (
          <ScrollView contentContainerStyle={styles.container}>
            <VStack space="md">
              <Card variant="elevated" style={styles.detailCard}>
                <VStack space="md">
                  <HStack style={styles.justifyBetween}>
                    <HStack space="xs" style={styles.alignCenter}>
                      {taskItem.isInternal && (
                        <LockIcon size={15} color="#868686" />
                      )}
                      <Badge
                        action={
                          taskItem.status === "Виконано"
                            ? "success"
                            : taskItem.status === "Очікує погодження"
                            ? "warning"
                            : "info"
                        }
                      >
                        <BadgeText
                          action={
                            taskItem.status === "Виконано"
                              ? "success"
                              : taskItem.status === "Очікує погодження"
                              ? "warning"
                              : "info"
                          }
                        >
                          {taskItem.status}
                        </BadgeText>
                      </Badge>
                    </HStack>

                    {taskItem.isInternal && (
                      <Badge action="muted">
                        <BadgeText action="muted">Внутрішня задача</BadgeText>
                      </Badge>
                    )}
                  </HStack>

                  <VStack space="2xs">
                    <Text size="2xs" subtle weight="semibold">
                      ЗМІСТ ЗАДАЧІ
                    </Text>
                    <Heading size="md">{taskItem.title}</Heading>
                  </VStack>

                  <View
                    style={[styles.divider, { backgroundColor: inputBorder }]}
                  />

                  <VStack space="2xs">
                    <Text size="2xs" subtle weight="semibold">
                      ТЕРМІН ВИКОНАННЯ
                    </Text>
                    <Text size="sm" weight="bold">
                      📅 До {taskItem.dueDate}
                    </Text>
                  </VStack>

                  <View
                    style={[styles.divider, { backgroundColor: inputBorder }]}
                  />

                  <VStack space="2xs">
                    <Text size="2xs" subtle weight="semibold">
                      СПРАВА
                    </Text>
                    <Text size="xs" weight="semibold">
                      № {currentCase.caseNumber} — {currentCase.title}
                    </Text>
                  </VStack>
                </VStack>
              </Card>

              <HStack space="sm">
                {taskItem.status === "Очікує погодження" && (
                  <Button
                    size="sm"
                    action="positive"
                    style={styles.flex1}
                    onPress={() => approveTask(currentCase.id, taskItem.id)}
                  >
                    <ButtonText>Погодити задачу</ButtonText>
                  </Button>
                )}

                {taskItem.status !== "Виконано" && (
                  <Button
                    size="sm"
                    variant="outline"
                    action="primary"
                    style={styles.flex1}
                    onPress={() => {
                      updateTaskInCase(currentCase.id, taskItem.id, {
                        status: "Виконано",
                      });
                      Alert.alert(
                        "Виконано",
                        "Задачу переведено у статус «Виконано»!"
                      );
                    }}
                  >
                    <ButtonText>Позначити виконаним</ButtonText>
                  </Button>
                )}
              </HStack>
            </VStack>
          </ScrollView>
        );
      }
    }

    // SUB-SCREEN: Tasks List in Case (Matches TasksScreen style, filtered to currentCase)
    if (activeCaseSubScreen === "tasks") {
      const todayStr = getLocalTodayStr();
      const visibleCaseTasks = currentCase.tasks
        .filter((t) => (role === "client" ? !t.isInternal : true))
        .filter((t) => {
          if (caseTaskFilter === "Актуальні") {
            if (t.status === "Виконано" || t.dueDate < todayStr) return false;
          } else if (caseTaskFilter === "На сьогодні") {
            if (t.dueDate !== todayStr) return false;
          } else if (caseTaskFilter === "Виконані") {
            if (t.status !== "Виконано") return false;
          } else if (caseTaskFilter === "Не виконані") {
            if (t.status === "Виконано") return false;
          }

          if (caseTaskSearchQuery.trim()) {
            const q = caseTaskSearchQuery.toLowerCase();
            if (!t.title.toLowerCase().includes(q)) return false;
          }
          return true;
        });

      return (
        <ScrollView contentContainerStyle={styles.container}>
          {/* Top Bar: Left = Filter Dropdown OR Sliding Search Field; Right = Circular Search / X Button */}
          <HStack space="xs" style={[styles.justifyBetween, { marginBottom: 12 }]}>
            {isCaseTaskSearchOpen ? (
              <HStack
                space="xs"
                style={[
                  styles.slidingSearchBar,
                  {
                    backgroundColor: isDark ? "#1E293B" : "#F1F5F9",
                    borderColor: "#2563EB",
                  },
                ]}
              >
                <SearchIcon size={16} color={isDark ? "#94A3B8" : "#64748B"} />
                <TextInput
                  autoFocus
                  placeholder="Пошук завдання..."
                  placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                  value={caseTaskSearchQuery}
                  onChangeText={setCaseTaskSearchQuery}
                  style={[styles.searchInput, { color: inputColor }]}
                />
              </HStack>
            ) : (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  setIsCaseTaskFilterPanelOpen(!isCaseTaskFilterPanelOpen)
                }
                style={styles.filterExpandBtn}
              >
                <HStack space="xs" style={styles.alignCenter}>
                  <Text size="sm" weight="bold">
                    {`${caseTaskFilter} (${visibleCaseTasks.length})`}
                  </Text>
                  {isCaseTaskFilterPanelOpen ? (
                    <ChevronUpIcon
                      size={18}
                      color={isDark ? "#94A3B8" : "#64748B"}
                    />
                  ) : (
                    <ChevronDownIcon
                      size={18}
                      color={isDark ? "#94A3B8" : "#64748B"}
                    />
                  )}
                </HStack>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                if (isCaseTaskSearchOpen) {
                  setCaseTaskSearchQuery("");
                  setIsCaseTaskSearchOpen(false);
                } else {
                  setIsCaseTaskSearchOpen(true);
                }
              }}
              style={[
                styles.circleSearchBtn,
                {
                  backgroundColor: isCaseTaskSearchOpen
                    ? isDark
                      ? "#334155"
                      : "#E2E8F0"
                    : isDark
                    ? "#1E293B"
                    : "#F1F5F9",
                  borderColor: inputBorder,
                },
              ]}
            >
              {isCaseTaskSearchOpen ? (
                <XIcon size={18} color={isDark ? "#F8FAFC" : "#0F172A"} />
              ) : (
                <SearchIcon size={18} color={isDark ? "#94A3B8" : "#475569"} />
              )}
            </TouchableOpacity>
          </HStack>

          {/* Expandable Status Filter Panel */}
          {isCaseTaskFilterPanelOpen && (
            <View style={styles.filterPanelCard}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <HStack space="xs">
                  {TASK_FILTERS.map((st) => {
                    const isActive = caseTaskFilter === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        onPress={() => setCaseTaskFilter(st)}
                        activeOpacity={0.7}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isActive
                              ? isDark
                                ? "#1E3A8A"
                                : "#DBEAFE"
                              : inputBg,
                            borderColor: isActive ? "#2563EB" : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="xs"
                          weight={isActive ? "bold" : "normal"}
                          style={{
                            color: isActive
                              ? isDark
                                ? "#93C5FD"
                                : "#1D4ED8"
                              : isDark
                              ? "#CBD5E1"
                              : "#475569",
                          }}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </HStack>
              </ScrollView>
            </View>
          )}

          {/* Tasks List */}
          <VStack space="sm">
            {visibleCaseTasks.length === 0 ? (
              <Card variant="elevated">
                <Text size="sm" subtle style={{ textAlign: "center" }}>
                  Немає завдань за цими критеріями.
                </Text>
              </Card>
            ) : (
              visibleCaseTasks.map((task) => (
                <TaskCardItem
                  key={task.id}
                  task={task}
                  isDark={isDark}
                  onPress={() => setSelectedTaskId(task.id)}
                />
              ))
            )}
          </VStack>
        </ScrollView>
      );
    }

    // MAIN CASE SCREEN
    return (
      <ScrollView contentContainerStyle={styles.container}>
        {/* 1. TOP HEADER: TITLE & CASE NUMBER & STATUS BADGE */}
        <VStack space="xs" style={styles.caseHeaderSection}>
          <HStack space="xs" style={styles.alignCenter}>
            <Text size="sm" weight="semibold" style={styles.caseNumberText}>
              Справа № {currentCase.caseNumber}
            </Text>
            <Badge
              action={
                currentCase.status === "В провадженні"
                  ? "info"
                  : currentCase.status === "Завершено"
                  ? "success"
                  : "warning"
              }
            >
              <BadgeText
                action={
                  currentCase.status === "В провадженні"
                    ? "info"
                    : currentCase.status === "Завершено"
                    ? "success"
                    : "warning"
                }
              >
                {currentCase.status}
              </BadgeText>
            </Badge>
          </HStack>

          <Heading size="xl">{currentCase.title}</Heading>
        </VStack>

        {/* 3. CARDS / BUTTONS ROW: ДОКУМЕНТИ | ЗАСІДАННЯ | РАХУНКИ | ЗАДАЧІ */}
        <HStack space="xs" style={styles.sectionButtonsRow}>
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
                <ReceiptIcon
                  size={24}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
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

        {/* 4. КАРТКА: КЛІЄНТ або АДВОКАТ */}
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

              <HStack space="xs" style={styles.actionButtonsRow}>
                <Button
                  size="xs"
                  action="primary"
                  style={styles.flex1}
                  onPress={() => {
                    if (onOpenChat) {
                      onOpenChat(
                        currentCase.clientId || "client-kovalenko",
                        currentCase.id
                      );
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
                      `mailto:${lawyerMockUser.email ?? "advokat@example.com"}`
                    ).catch(() =>
                      Alert.alert(
                        "Помилка",
                        "Не вдалося відкрити поштовий клієнт"
                      )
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
                      `tel:${lawyerMockUser.phone ?? "+380501234567"}`
                    ).catch(() =>
                      Alert.alert("Помилка", "Не вдалося здійснити дзвінок")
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

              <HStack space="xs" style={styles.actionButtonsRow}>
                <Button
                  size="xs"
                  action="primary"
                  style={styles.flex1}
                  onPress={() => {
                    if (onOpenChat) {
                      onOpenChat(
                        currentCase.clientId || "client-kovalenko",
                        currentCase.id
                      );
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
                          "Не вдалося відкрити поштовий клієнт"
                        )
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
                        Alert.alert("Помилка", "Не вдалося здійснити дзвінок")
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

        {/* 5. ОСОБИСТІ НОТАТКИ */}
        {role === "lawyer" && (
          <Card
            variant="elevated"
            style={[
              styles.paleYellowNotesCard,
              {
                backgroundColor: isDark ? "#42381C" : "#FEFCE8",
                borderColor: isDark ? "#715E29" : "#FEF08A",
              },
            ]}
          >
            <VStack space="sm">
              <HStack style={styles.justifyBetween}>
                <Heading size="sm">Особисті нотатки</Heading>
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
                    <Box
                      key={note.id}
                      style={[
                        styles.paleYellowNoteItem,
                        {
                          backgroundColor: isDark ? "#2E2613" : "#FEF9C3",
                          borderLeftColor: isDark ? "#EAB308" : "#CA8A04",
                        },
                      ]}
                    >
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
      </ScrollView>
    );
  }

  // DEFAULT VIEW: CASES LIST (with sliding search field + right circular search/close button)
  const filteredCases = displayCases.filter((c) => {
    if (caseStatusFilter !== "Всі" && c.status !== caseStatusFilter) {
      return false;
    }
    if (caseSearchQuery.trim()) {
      const q = caseSearchQuery.toLowerCase();
      const matchNumber = c.caseNumber.toLowerCase().includes(q);
      const matchTitle = c.title.toLowerCase().includes(q);
      const matchClient = c.clientName.toLowerCase().includes(q);
      if (!matchNumber && !matchTitle && !matchClient) return false;
    }
    return true;
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top Header: Left = "Всі провадження (X) ▼" OR Sliding Search Input; Right = Circular Search / X Button */}
      <HStack space="xs" style={[styles.justifyBetween, styles.mb4]}>
        {isCaseSearchOpen ? (
          <HStack
            space="xs"
            style={[
              styles.slidingSearchBar,
              {
                backgroundColor: isDark ? "#1E293B" : "#F1F5F9",
                borderColor: "#2563EB",
              },
            ]}
          >
            <SearchIcon size={16} color={isDark ? "#94A3B8" : "#64748B"} />
            <TextInput
              autoFocus
              placeholder="Пошук за номером, назвою чи клієнтом..."
              placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
              value={caseSearchQuery}
              onChangeText={setCaseSearchQuery}
              style={[styles.searchInput, { color: inputColor }]}
            />
          </HStack>
        ) : (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            style={styles.filterExpandBtn}
          >
            <HStack space="xs" style={styles.alignCenter}>
              <Text size="sm" weight="bold">
                {caseStatusFilter === "Всі"
                  ? `Всі провадження (${displayCases.length})`
                  : `${caseStatusFilter} (${filteredCases.length})`}
              </Text>
              {isFilterPanelOpen ? (
                <ChevronUpIcon
                  size={18}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
              ) : (
                <ChevronDownIcon
                  size={18}
                  color={isDark ? "#94A3B8" : "#64748B"}
                />
              )}
            </HStack>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            if (isCaseSearchOpen) {
              setCaseSearchQuery("");
              setIsCaseSearchOpen(false);
            } else {
              setIsCaseSearchOpen(true);
            }
          }}
          style={[
            styles.circleSearchBtn,
            {
              backgroundColor: isCaseSearchOpen
                ? isDark
                  ? "#334155"
                  : "#E2E8F0"
                : isDark
                ? "#1E293B"
                : "#F1F5F9",
              borderColor: inputBorder,
            },
          ]}
        >
          {isCaseSearchOpen ? (
            <XIcon size={18} color={isDark ? "#F8FAFC" : "#0F172A"} />
          ) : (
            <SearchIcon size={18} color={isDark ? "#94A3B8" : "#475569"} />
          )}
        </TouchableOpacity>
      </HStack>

      {/* Expandable Status Filter Panel (Only status chips, search is separate) */}
      {isFilterPanelOpen && (
        <View style={styles.filterPanelCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <HStack space="xs">
              {(
                ["Всі", "В провадженні", "Зупинено", "Завершено"] as const
              ).map((st) => {
                const isActive = caseStatusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setCaseStatusFilter(st)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isActive
                          ? isDark
                            ? "#1E3A8A"
                            : "#DBEAFE"
                          : inputBg,
                        borderColor: isActive ? "#2563EB" : inputBorder,
                      },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight={isActive ? "bold" : "normal"}
                      style={{
                        color: isActive
                          ? isDark
                            ? "#93C5FD"
                            : "#1D4ED8"
                          : isDark
                          ? "#CBD5E1"
                          : "#475569",
                      }}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </HStack>
          </ScrollView>
        </View>
      )}

      {/* List of cases */}
      <VStack space="md">
        {filteredCases.length === 0 ? (
          <Card variant="elevated">
            <Text
              size="sm"
              subtle
              style={{ textAlign: "center", paddingVertical: 12 }}
            >
              Справ за цими критеріями не знайдено.
            </Text>
          </Card>
        ) : (
          filteredCases.map((c) => (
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
                    <Badge
                      action={
                        c.status === "В провадженні"
                          ? "info"
                          : c.status === "Завершено"
                          ? "success"
                          : "warning"
                      }
                    >
                      <BadgeText
                        action={
                          c.status === "В провадженні"
                            ? "info"
                            : c.status === "Завершено"
                            ? "success"
                            : "warning"
                        }
                      >
                        {c.status}
                      </BadgeText>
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
                  </HStack>
                </VStack>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </VStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  caseButtons: {
    alignItems: "center",
    justifyContent: "space-between",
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
  caseHeaderSection: {
    marginTop: 10,
    marginBottom: 12,
  },
  caseNumberText: {
    color: "#5675a8",
  },
  stateCard: {
    marginBottom: 14,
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
  docRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#CBD5E150",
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
  paleYellowNotesCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  notesStack: {
    marginTop: 6,
  },
  paleYellowNoteItem: {
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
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
  },
  alignEnd: {
    alignItems: "flex-end",
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
  },
  modalButtons: {
    marginTop: 12,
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
  subHeading: {
    paddingBottom: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterExpandBtn: {
    paddingHorizontal: 2,
    paddingVertical: 6,
  },
  slidingSearchBar: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  circleSearchBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  filterPanelCard: {
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  hearingsHeaderActions: {
    marginBottom: 10,
  },
  detailCard: {
    padding: 18,
    borderRadius: 14,
  },
  divider: {
    height: 1,
    width: "100%",
  },
  vkzBox: {
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
  },
});
