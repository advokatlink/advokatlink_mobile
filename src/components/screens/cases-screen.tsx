import { toast } from "@/context/toast-context";
import {
  Badge,
  BadgeText,
  Box,
  Button,
  ButtonIcon,
  ButtonText,
  Card,
  Chip,
  DatePickerField,
  TimePickerField,
  EmptyState,
  FormScreenLayout,
  Heading,
  HStack,
  Input,
  ModalSheet,
  SelectDropdown,
  Text,
  useBaseTheme,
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
  ExternalLinkIcon,
  FileTextIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  PlusIcon,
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
import { useRole } from "@/context/role-context";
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
    clients,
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
    deleteCase,
    deleteNoteInCase,
    deleteHearingInCase,
    deleteTaskInCase,
    deleteInvoice,
  } = useAppData();
  const { role, user, lawyerProfile } = useRole();
  const { colorMode } = useGluestack();
  const { colors } = useBaseTheme();
  const isDark = colorMode === "dark";

  // Filter cases for client vs lawyer
  const displayCases =
    role === "client"
      ? cases.filter((c) => !user?.id || c.clientId === user.id)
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
  const [isSubmittingCase, setIsSubmittingCase] = useState(false);
  const [newCaseNumber, setNewCaseNumber] = useState("");
  const [newCaseTitle, setNewCaseTitle] = useState("");
  const [newCaseClientId, setNewCaseClientId] = useState<string | null>(null);
  const [newCaseType, setNewCaseType] = useState<
    "Цивільна" | "Господарська" | "Кримінальна" | "Адміністративна"
  >("Цивільна");

  // Modal: Add / Edit Google Drive folder URL
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [driveUrlInput, setDriveUrlInput] = useState("");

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
  const [newTaskDueDate, setNewTaskDueDate] = useState(() => getLocalTodayStr());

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
  const [newHearingDate, setNewHearingDate] = useState(() => getLocalTodayStr());
  const [newHearingStartTime, setNewHearingStartTime] = useState("10:00");
  const [newHearingEndTime, setNewHearingEndTime] = useState("");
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
  const [newInvoiceDueDate, setNewInvoiceDueDate] = useState(() => getLocalTodayStr());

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
        headerActionRef.current = () => {
          setNewHearingDate((prev) => prev || getLocalTodayStr());
          setIsAddHearingOpen(true);
        };
      }
      return;
    }

    if (activeCaseSubScreen === "invoices") {
      if (selectedInvoice) {
        const currentInv =
          invoices.find((i) => i.id === selectedInvoice.id) ?? selectedInvoice;
        headerActionRef.current = () => handleOpenEditInvoice(currentInv);
      } else {
        headerActionRef.current = () => {
          setNewInvoiceDueDate((prev) => prev || getLocalTodayStr());
          setIsCreateInvoiceOpen(true);
        };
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
        headerActionRef.current = () => {
          setNewTaskDueDate((prev) => prev || getLocalTodayStr());
          setIsProposeTaskOpen(true);
        };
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
      toast.error("Помилка", "Заповніть назву та номер справи.");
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
    toast.success("Оновлено", "Дані справи успішно змінено!");
  };

  const handleCreateCase = () => {
    if (isSubmittingCase) return;
    const chosenClient = clients.find((c) => c.id === newCaseClientId);
    if (!newCaseNumber.trim() || !newCaseTitle.trim() || !chosenClient) {
      toast.error("Помилка", "Будь ласка, заповніть номер справи, назву та оберіть клієнта.");
      return;
    }
    setIsSubmittingCase(true);
    try {
      addCase({
        caseNumber: newCaseNumber.trim(),
        title: newCaseTitle.trim(),
        caseType: newCaseType,
        clientId: chosenClient.id,
        clientName: chosenClient.name,
        clientPhone: chosenClient.phone,
        clientEmail: chosenClient.email,
      });
      setIsCreateCaseOpen(false);
      setNewCaseNumber("");
      setNewCaseTitle("");
      setNewCaseClientId(null);
      toast.success("Створено", "Нову справу успішно додано!");
    } finally {
      setIsSubmittingCase(false);
    }
  };

  const handleSavePublicState = () => {
    if (!selectedCase || !newStateText.trim()) return;
    updateCasePublicState(selectedCase.id, newStateText.trim());
    setSelectedCase((prev) =>
      prev ? { ...prev, currentPublicState: newStateText.trim() } : null
    );
    setIsEditStateOpen(false);
    setNewStateText("");
    toast.success("Успіх", "Стан справи оновлено!");
  };

  const handleAddNote = () => {
    if (!selectedCase || !newNoteText.trim()) return;
    addNoteToCase(selectedCase.id, newNoteText.trim());
    setIsAddNoteOpen(false);
    setNewNoteText("");
    toast.success("Збережено", "Особисту нотатку додано до справи!");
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
    toast.success("Оновлено", "Нотатку успішно відредаговано!");
  };

  const handleProposeTask = () => {
    if (!selectedCase || !newTaskTitle.trim()) {
      toast.error("Помилка", "Введіть опис задачі.");
      return;
    }
    proposeTask(
      selectedCase.id,
      newTaskTitle.trim(),
      newTaskDueDate.trim() || undefined
    );
    setIsProposeTaskOpen(false);
    setNewTaskTitle("");
    toast.success("Збережено", role === "lawyer"
        ? "Задачу додано до справи!"
        : "Вашу задачу надіслано адвокату на розгляд!");
  };

  const handleSaveEditTaskInCase = () => {
    if (!selectedCase || !selectedTaskId || !editTaskTitle.trim()) {
      toast.error("Помилка", "Введіть опис задачі.");
      return;
    }
    updateTaskInCase(selectedCase.id, selectedTaskId, {
      title: editTaskTitle.trim(),
      dueDate: editTaskDueDate.trim() || getLocalTodayStr(),
      status: editTaskStatus,
    });
    setIsEditTaskOpen(false);
    toast.success("Оновлено", "Задачу успішно відредаговано!");
  };

  const handleAddHearing = () => {
    if (!selectedCase || !newHearingCourt.trim() || !newHearingDate.trim() || !newHearingStartTime.trim()) {
      toast.error("Помилка", "Вкажіть назву суду, дату та час початку засідання.");
      return;
    }
    const formattedTime = newHearingEndTime.trim()
      ? `${newHearingStartTime.trim()} - ${newHearingEndTime.trim()}`
      : newHearingStartTime.trim();
    addHearingToCase(selectedCase.id, {
      hearingType: newHearingType.trim(),
      date: newHearingDate.trim(),
      time: formattedTime,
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
    toast.success("Успіх", "Засідання успішно призначено та збережено!");
  };

  const handleSyncToCalendar = () => {
    if (!selectedCase) return;
    const hearingsCount = selectedCase.hearings.length;
    if (hearingsCount === 0) {
      toast.info("Календар", "У цій справі ще немає засідань для експорту.");
      return;
    }
    toast.info("Синхронізація з календарем", `Розклад (${hearingsCount} засідань) справи № ${selectedCase.caseNumber} успішно експортовано в системний календар телефону!`);
  };

  const handleCreateInvoiceSubmit = () => {
    if (!selectedCase) return;
    const num = parseFloat(newInvoiceAmount);
    if (!num || num <= 0) {
      toast.error("Помилка", "Вкажіть коректну суму.");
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
    toast.success("Створено", "Новий рахунок успішно виставлено!");
  };

  const handleSaveEditInvoice = () => {
    if (!selectedInvoice) return;
    const num = parseFloat(editInvoiceAmount);
    if (!num || num <= 0) {
      toast.error("Помилка", "Вкажіть коректну суму.");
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
    toast.success("Оновлено", "Рахунок успішно відредаговано!");
  };

  // Helper colors
  const inputBg = isDark ? "#252525" : "#F7F6F3";
  const inputColor = isDark ? "#E3E3E3" : "#37352F";
  const inputBorder = isDark ? "#3C3C3C" : "#DFDFDC";
  const sectionBtnBg = isDark ? "#202020" : "#FFFFFF";
  const sectionBtnBorder = isDark ? "#2F2F2F" : "#E9E9E7";

  // ============================================================================
  // SEPARATE FULL-SCREEN FORM VIEWS (Replacing all Modals)
  // ============================================================================

  // FORM 1: Create New Case
  if (isCreateCaseOpen) {
    return (
      <FormScreenLayout
        submitLabel="Створити"
        isSubmitting={isSubmittingCase}
        onCancel={() => setIsCreateCaseOpen(false)}
        onSubmit={handleCreateCase}
      >
        <Input
          label="Номер справи"
          placeholder="Введіть номер"
          value={newCaseNumber}
          onChangeText={setNewCaseNumber}
        />

        <Input
          label="Назва справи"
          placeholder="Назва справи"
          value={newCaseTitle}
          onChangeText={setNewCaseTitle}
        />

        <SelectDropdown
          label="Клієнт"
          placeholder="Оберіть клієнта"
          value={newCaseClientId}
          onChange={(clientId) => setNewCaseClientId(clientId)}
          options={clients.map((c) => ({
            value: c.id,
            label: c.name,
            subtitle: c.email || c.phone || undefined,
          }))}
          emptyText="Немає клієнтів. Спочатку додайте клієнта у розділі «Клієнти»."
        />

        <VStack space="xs">
          <Text size="xs" subtle weight="medium">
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
            ).map((type) => (
              <Chip
                key={type}
                label={type}
                selected={newCaseType === type}
                onPress={() => setNewCaseType(type)}
              />
            ))}
          </HStack>
        </VStack>
      </FormScreenLayout>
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
      const handleDeleteCase = () => {
        Alert.alert(
          "Видалити справу?",
          "Справу буде переміщено в архів (Soft Delete).",
          [
            { text: "Скасувати", style: "cancel" },
            {
              text: "Видалити",
              style: "destructive",
              onPress: () => {
                deleteCase(currentCase.id);
                setIsEditCaseOpen(false);
                setSelectedCase(null);
                toast.success("Видалено", "Справу видалено.");
              },
            },
          ]
        );
      };

      return (
        <FormScreenLayout
          submitLabel="Зберегти"
          onCancel={() => setIsEditCaseOpen(false)}
          onSubmit={handleSaveEditCase}
          onDelete={role === "lawyer" ? handleDeleteCase : undefined}
          deleteLabel="Видалити справу"
        >
          <Input
            label="Номер справи"
            placeholder="Введіть номер"
            value={editCaseNumber}
            onChangeText={setEditCaseNumber}
          />

          <Input
            label="Назва справи"
            placeholder="Назва справи"
            multiline
            value={editCaseTitle}
            onChangeText={setEditCaseTitle}
          />

          <VStack space="xs">
            <Text size="xs" subtle weight="medium">
              Статус провадження
            </Text>
            <HStack space="xs" style={{ flexWrap: "wrap", gap: 6 }}>
              {(["В провадженні", "Зупинено", "Завершено"] as const).map((st) => (
                <Chip
                  key={st}
                  label={st}
                  selected={editCaseStatus === st}
                  onPress={() => setEditCaseStatus(st)}
                />
              ))}
            </HStack>
          </VStack>
        </FormScreenLayout>
      );
    }

    // FORM 3: Edit Public State
    if (isEditStateOpen) {
      return (
        <FormScreenLayout
          submitLabel="Зберегти"
          onCancel={() => setIsEditStateOpen(false)}
          onSubmit={handleSavePublicState}
        >
          <Input
            label="Стан справи"
            placeholder="Опишіть поточний стан справи..."
            multiline
            numberOfLines={4}
            value={newStateText}
            onChangeText={setNewStateText}
          />
        </FormScreenLayout>
      );
    }

    // FORM 4: Add Personal Note
    if (isAddNoteOpen) {
      return (
        <FormScreenLayout
          subtitle="Видно тільки вам (приховано від клієнта)."
          submitLabel="Додати"
          onCancel={() => setIsAddNoteOpen(false)}
          onSubmit={handleAddNote}
        >
          <Input
            label="Текст нотатки"
            placeholder="Введіть текст нотатки..."
            multiline
            numberOfLines={4}
            value={newNoteText}
            onChangeText={setNewNoteText}
          />
        </FormScreenLayout>
      );
    }

    // FORM 5: Edit Personal Note
    if (editingNote) {
      const handleDeleteNote = () => {
        Alert.alert(
          "Видалити нотатку?",
          "Нотатку буде приховано (Soft Delete).",
          [
            { text: "Скасувати", style: "cancel" },
            {
              text: "Видалити",
              style: "destructive",
              onPress: () => {
                deleteNoteInCase(currentCase.id, editingNote.id);
                setEditingNote(null);
                toast.success("Видалено", "Нотатку видалено.");
              },
            },
          ]
        );
      };

      return (
        <FormScreenLayout
          submitLabel="Зберегти"
          onCancel={() => setEditingNote(null)}
          onSubmit={handleSaveEditNote}
          onDelete={role === "lawyer" ? handleDeleteNote : undefined}
          deleteLabel="Видалити нотатку"
        >
          <Input
            label="Текст нотатки"
            placeholder="Текст нотатки..."
            multiline
            numberOfLines={4}
            value={editNoteText}
            onChangeText={setEditNoteText}
          />
        </FormScreenLayout>
      );
    }

    // FORM 6: Add Hearing
    if (isAddHearingOpen) {
      return (
        <FormScreenLayout
          submitLabel="Додати"
          onCancel={() => setIsAddHearingOpen(false)}
          onSubmit={handleAddHearing}
        >
          <Input
            label="Тип / процесуальний формат"
            placeholder="Тип засідання"
            value={newHearingType}
            onChangeText={setNewHearingType}
          />

          <DatePickerField
            label="Дата засідання"
            value={newHearingDate}
            onChange={setNewHearingDate}
          />

          <HStack space="sm" style={{ width: "100%" }}>
            <TimePickerField
              label="Час початку"
              placeholder="Початок"
              value={newHearingStartTime}
              onChange={setNewHearingStartTime}
              containerStyle={{ flex: 1 }}
            />
            <TimePickerField
              label="Час завершення"
              placeholder="Необов'язково"
              value={newHearingEndTime}
              onChange={setNewHearingEndTime}
              allowClear
              containerStyle={{ flex: 1 }}
            />
          </HStack>

          <Input
            label="Назва суду"
            placeholder="Введіть назву суду"
            value={newHearingCourt}
            onChangeText={setNewHearingCourt}
          />

          <Input
            label="Адреса суду"
            placeholder="Введіть адресу суду"
            value={newHearingAddress}
            onChangeText={setNewHearingAddress}
          />

          <Input
            label="Зал засідань"
            placeholder="Номер залу"
            value={newHearingRoom}
            onChangeText={setNewHearingRoom}
          />

          <Input
            label="Склад суду / Суддя"
            placeholder="ПІБ судді"
            value={newHearingJudge}
            onChangeText={setNewHearingJudge}
          />

          <VStack space="xs">
            <Text size="xs" subtle weight="medium">
              Формат
            </Text>
            <HStack space="xs">
              {(["Очно", "В режимі ВКЗ"] as const).map((fmt) => (
                <Chip
                  key={fmt}
                  label={fmt}
                  selected={newHearingFormat === fmt}
                  onPress={() => setNewHearingFormat(fmt)}
                />
              ))}
            </HStack>
          </VStack>

          {newHearingFormat === "В режимі ВКЗ" && (
            <Input
              label="Посилання на ВКЗ"
              placeholder="https://vkz.court.gov.ua/..."
              value={newHearingVkzUrl}
              onChangeText={setNewHearingVkzUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          )}
        </FormScreenLayout>
      );
    }

    // FORM 7: Create Invoice
    if (isCreateInvoiceOpen) {
      return (
        <FormScreenLayout
          submitLabel="Створити"
          onCancel={() => setIsCreateInvoiceOpen(false)}
          onSubmit={handleCreateInvoiceSubmit}
        >
          <Input
            label="Номер рахунку (опціонально)"
            placeholder="Введіть номер рахунку"
            value={newInvoiceNumber}
            onChangeText={setNewInvoiceNumber}
          />

          <Input
            label="Сума (грн)"
            placeholder="0"
            keyboardType="numeric"
            value={newInvoiceAmount}
            onChangeText={setNewInvoiceAmount}
          />

          <Input
            label="Опис / Послуга"
            placeholder="Введіть опис послуги"
            value={newInvoiceService}
            onChangeText={setNewInvoiceService}
          />

          <DatePickerField
            label="Крайній термін оплати"
            value={newInvoiceDueDate}
            onChange={setNewInvoiceDueDate}
          />
        </FormScreenLayout>
      );
    }

    // FORM 8: Edit Invoice
    if (isEditInvoiceOpen && selectedInvoice) {
      const handleDeleteInvoice = () => {
        Alert.alert(
          "Видалити рахунок?",
          "Рахунок буде переміщено в архів (Soft Delete).",
          [
            { text: "Скасувати", style: "cancel" },
            {
              text: "Видалити",
              style: "destructive",
              onPress: () => {
                deleteInvoice(selectedInvoice.id);
                setIsEditInvoiceOpen(false);
                setSelectedInvoice(null);
                toast.success("Видалено", "Рахунок видалено.");
              },
            },
          ]
        );
      };

      return (
        <FormScreenLayout
          submitLabel="Зберегти"
          onCancel={() => setIsEditInvoiceOpen(false)}
          onSubmit={handleSaveEditInvoice}
          onDelete={role === "lawyer" ? handleDeleteInvoice : undefined}
          deleteLabel="Видалити рахунок"
        >
          <Input
            label="Номер рахунку"
            value={editInvoiceNumber}
            onChangeText={setEditInvoiceNumber}
          />

          <Input
            label="Сума (грн)"
            keyboardType="numeric"
            value={editInvoiceAmount}
            onChangeText={setEditInvoiceAmount}
          />

          <Input
            label="Послуга / Опис"
            multiline
            value={editInvoiceService}
            onChangeText={setEditInvoiceService}
          />

          <DatePickerField
            label="Крайній термін оплати"
            value={editInvoiceDueDate}
            onChange={setEditInvoiceDueDate}
          />

          <VStack space="xs">
            <Text size="xs" subtle weight="medium">
              Статус
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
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
                  <Chip
                    key={st}
                    label={st}
                    selected={editInvoiceStatus === st}
                    onPress={() => setEditInvoiceStatus(st)}
                  />
                ))}
              </HStack>
            </ScrollView>
          </VStack>
        </FormScreenLayout>
      );
    }

    // FORM 9: Add / Propose Task in Case
    if (isProposeTaskOpen) {
      return (
        <FormScreenLayout
          submitLabel="Зберегти"
          onCancel={() => setIsProposeTaskOpen(false)}
          onSubmit={handleProposeTask}
        >
          <Input
            label="Опис задачі"
            placeholder="Опишіть дію або документ..."
            multiline
            numberOfLines={4}
            value={newTaskTitle}
            onChangeText={setNewTaskTitle}
          />

          <DatePickerField
            label="Термін виконання"
            value={newTaskDueDate}
            onChange={setNewTaskDueDate}
          />
        </FormScreenLayout>
      );
    }

    // FORM 10: Edit Task in Case
    if (isEditTaskOpen && selectedTaskId) {
      const handleDeleteTask = () => {
        Alert.alert(
          "Видалити задачу?",
          "Задачу буде переміщено в архів (Soft Delete).",
          [
            { text: "Скасувати", style: "cancel" },
            {
              text: "Видалити",
              style: "destructive",
              onPress: () => {
                deleteTaskInCase(currentCase.id, selectedTaskId);
                setIsEditTaskOpen(false);
                setSelectedTaskId(null);
                toast.success("Видалено", "Задачу видалено.");
              },
            },
          ]
        );
      };

      return (
        <FormScreenLayout
          submitLabel="Зберегти"
          onCancel={() => setIsEditTaskOpen(false)}
          onSubmit={handleSaveEditTaskInCase}
          onDelete={role === "lawyer" ? handleDeleteTask : undefined}
          deleteLabel="Видалити задачу"
        >
          <Input
            label="Опис задачі"
            placeholder="Опис задачі..."
            multiline
            numberOfLines={4}
            value={editTaskTitle}
            onChangeText={setEditTaskTitle}
          />

          <DatePickerField
            label="Термін виконання"
            value={editTaskDueDate}
            onChange={setEditTaskDueDate}
          />

          <VStack space="xs">
            <Text size="xs" subtle weight="medium">
              Статус задачі
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
              <HStack space="xs">
                {(["В процесі", "Очікує погодження", "Виконано"] as const).map((st) => (
                  <Chip
                    key={st}
                    label={st}
                    selected={editTaskStatus === st}
                    onPress={() => setEditTaskStatus(st)}
                  />
                ))}
              </HStack>
            </ScrollView>
          </VStack>
        </FormScreenLayout>
      );
    }

    // SUB-SCREEN: Documents
    if (activeCaseSubScreen === "docs") {
      const hasDriveLink = Boolean(currentCase.googleDriveFolderUrl?.trim());

      const openDriveModal = () => {
        setDriveUrlInput(currentCase.googleDriveFolderUrl ?? "");
        setIsDriveModalOpen(true);
      };

      const handleSaveDriveUrl = () => {
        const raw = driveUrlInput.trim();
        if (!raw) {
          toast.error("Помилка", "Вставте посилання на Google Drive.");
          return;
        }
        const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
        updateCase(currentCase.id, { googleDriveFolderUrl: normalized });
        setSelectedCase((prev) =>
          prev ? { ...prev, googleDriveFolderUrl: normalized } : null
        );
        setIsDriveModalOpen(false);
        toast.success(
          hasDriveLink ? "Оновлено" : "Додано",
          "Посилання на Google Drive збережено."
        );
      };

      const handleDeleteDriveUrl = () => {
        Alert.alert(
          "Видалити посилання?",
          "Посилання на папку Google Drive буде прибрано з цієї справи.",
          [
            { text: "Скасувати", style: "cancel" },
            {
              text: "Видалити",
              style: "destructive",
              onPress: () => {
                updateCase(currentCase.id, { googleDriveFolderUrl: "" });
                setSelectedCase((prev) =>
                  prev ? { ...prev, googleDriveFolderUrl: "" } : null
                );
                setDriveUrlInput("");
                setIsDriveModalOpen(false);
                toast.success("Видалено", "Посилання на Google Drive видалено.");
              },
            },
          ]
        );
      };

      return (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.container}
        >
          {!hasDriveLink ? (
            <EmptyState
              icon={<FileTextIcon size={28} color={colors.textTertiary} />}
              title="Документів поки немає"
              description={
                role === "lawyer"
                  ? "Додайте посилання на папку справи в Google Drive, щоб мати швидкий доступ до матеріалів."
                  : "Адвокат ще не додав посилання на папку Google Drive для цієї справи."
              }
              action={
                role === "lawyer" ? (
                  <Button size="md" action="primary" onPress={openDriveModal}>
                    <ButtonIcon as={PlusIcon} size={16} />
                    <ButtonText>Додати посилання на Google Drive</ButtonText>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <VStack space="md">
              <HStack space="sm" style={{ alignItems: "center", width: "100%" }}>
                <Button
                  size="lg"
                  action="primary"
                  style={{ flex: 1 }}
                  onPress={() =>
                    Linking.openURL(currentCase.googleDriveFolderUrl).catch(() =>
                      toast.error(
                        "Помилка",
                        "Не вдалося відкрити посилання на Google Drive"
                      )
                    )
                  }
                >
                  <ButtonIcon as={ExternalLinkIcon} size={18} />
                  <ButtonText>Відкрити Google Drive</ButtonText>
                </Button>

                {role === "lawyer" && (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={openDriveModal}
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                      backgroundColor: colors.bgSecondary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <EditIcon size={18} color={colors.text} />
                  </TouchableOpacity>
                )}
              </HStack>

              {currentCase.documents.length > 0 && (
                <Card variant="filled" style={styles.subScreenCard}>
                  <VStack space="xs">
                    {currentCase.documents.map((doc) => (
                      <HStack key={doc.id} style={styles.docRow}>
                        <HStack space="xs" style={styles.flex1}>
                          <FileTextIcon size={16} color={colors.textSecondary} />
                          <Text size="xs">{doc.title}</Text>
                        </HStack>
                        <Text size="2xs" subtle>
                          {doc.dateAdded}
                        </Text>
                      </HStack>
                    ))}
                  </VStack>
                </Card>
              )}
            </VStack>
          )}

          <ModalSheet
            visible={isDriveModalOpen}
            onClose={() => setIsDriveModalOpen(false)}
            title={
              hasDriveLink
                ? "Редагувати посилання Google Drive"
                : "Додати посилання Google Drive"
            }
            footer={
              <>
                <Button
                  size="sm"
                  variant="outline"
                  action="default"
                  onPress={() => setIsDriveModalOpen(false)}
                >
                  <ButtonText>Скасувати</ButtonText>
                </Button>
                <Button size="sm" action="primary" onPress={handleSaveDriveUrl}>
                  <ButtonText>Зберегти</ButtonText>
                </Button>
              </>
            }
          >
            <Input
              label="Посилання на папку Google Drive"
              placeholder="https://drive.google.com/..."
              value={driveUrlInput}
              onChangeText={setDriveUrlInput}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            {hasDriveLink && (
              <Button
                size="sm"
                variant="outline"
                action="negative"
                onPress={handleDeleteDriveUrl}
              >
                <ButtonText>Видалити посилання</ButtonText>
              </Button>
            )}
          </ModalSheet>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Hearing Detail
    if (selectedHearing) {
      return (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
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
                    style={{ color: "#2383E2" }}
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
                        { backgroundColor: isDark ? "#202020" : "#E7F3F8" },
                      ]}
                    >
                      <Text
                        size="xs"
                        weight="semibold"
                        style={{ color: "#2383E2" }}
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
                    toast.info("Календар", `Засідання від ${selectedHearing.date} додано в календар!`);
                  }}
                  style={{ marginTop: 8 }}
                >
                  <ButtonIcon as={CalendarIcon} size={16} />
                  <ButtonText>Занести в календар</ButtonText>
                </Button>

                {role === "lawyer" && (
                  <Button
                    size="sm"
                    variant="outline"
                    action="negative"
                    onPress={() => {
                      Alert.alert(
                        "Видалити засідання?",
                        "Засідання буде переміщено в архів (Soft Delete).",
                        [
                          { text: "Скасувати", style: "cancel" },
                          {
                            text: "Видалити",
                            style: "destructive",
                            onPress: () => {
                              deleteHearingInCase(currentCase.id, selectedHearing.id);
                              setSelectedHearing(null);
                              toast.success("Видалено", "Засідання видалено.");
                            },
                          },
                        ]
                      );
                    }}
                  >
                    <ButtonText>Видалити засідання</ButtonText>
                  </Button>
                )}
              </VStack>
            </Card>
          </VStack>
        </ScrollView>
      );
    }

    // SUB-SCREEN: Hearings List
    if (activeCaseSubScreen === "hearings") {
      return (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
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
                    color={isDark ? "#529CCA" : "#2383E2"}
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
                        style={{ color: "#2383E2" }}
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
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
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
                  <Heading size="xl" style={{ color: "#2383E2" }}>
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
                    <Text size="xs" weight="bold" style={{ color: "#D44C47" }}>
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
                      { backgroundColor: isDark ? "#202020" : "#F7F6F3" },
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
                    toast.success("Успіх", "Рахунок відзначено як «Сплачено»!");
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
                    toast.info("Скасовано", "Рахунок переведено у статус скасованих.");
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
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
          <VStack space="sm">
            {/* Top Bar: Left = Status Dropdown OR Sliding Search Field; Right = Circular Search / X Button */}
            <HStack space="xs" style={styles.justifyBetween}>
              {isInvoiceSearchOpen ? (
                <HStack
                  space="xs"
                  style={[
                    styles.slidingSearchBar,
                    {
                      backgroundColor: isDark ? "#252525" : "#F7F6F3",
                      borderColor: "#2383E2",
                    },
                  ]}
                >
                  <SearchIcon
                    size={16}
                    color={isDark ? "#9B9B9B" : "#787774"}
                  />
                  <TextInput
                    autoFocus
                    placeholder="Пошук за номером чи послугою..."
                    placeholderTextColor={isDark ? "#6B6B6B" : "#9B9A97"}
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
                        color={isDark ? "#9B9B9B" : "#787774"}
                      />
                    ) : (
                      <ChevronDownIcon
                        size={16}
                        color={isDark ? "#9B9B9B" : "#787774"}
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
                      ? isDark ? "#2F2F2F" : "#E9E9E7"
                      : isDark ? "#252525" : "#F7F6F3",
                    borderColor: inputBorder,
                  },
                ]}
              >
                {isInvoiceSearchOpen ? (
                  <XIcon size={18} color={isDark ? "#E3E3E3" : "#37352F"} />
                ) : (
                  <SearchIcon
                    size={18}
                    color={isDark ? "#9B9B9B" : "#787774"}
                  />
                )}
              </TouchableOpacity>
            </HStack>

            {/* Expandable status filter chips (no search bar inside) */}
            {isInvoiceFilterPanelOpen && (
              <View style={styles.filterPanelCard}>
                <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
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
                                ? isDark ? "#1D282E" : "#E7F3F8"
                                : inputBg,
                              borderColor: isActive ? "#2383E2" : inputBorder,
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
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
            <VStack space="md">
              <Card variant="elevated" style={styles.detailCard}>
                <VStack space="md">
                  <HStack style={styles.justifyBetween}>
                    <HStack space="xs" style={styles.alignCenter}>
                      {taskItem.isInternal && (
                        <LockIcon size={15} color="#9B9A97" />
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
                      toast.info("Виконано", "Задачу переведено у статус «Виконано»!");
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
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
          {/* Top Bar: Left = Filter Dropdown OR Sliding Search Field; Right = Circular Search / X Button */}
          <HStack space="xs" style={[styles.justifyBetween, { marginBottom: 12 }]}>
            {isCaseTaskSearchOpen ? (
              <HStack
                space="xs"
                style={[
                  styles.slidingSearchBar,
                  {
                    backgroundColor: isDark ? "#252525" : "#F7F6F3",
                    borderColor: "#2383E2",
                  },
                ]}
              >
                <SearchIcon size={16} color={isDark ? "#9B9B9B" : "#787774"} />
                <TextInput
                  autoFocus
                  placeholder="Пошук завдання..."
                  placeholderTextColor={isDark ? "#6B6B6B" : "#9B9A97"}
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
                      color={isDark ? "#9B9B9B" : "#787774"}
                    />
                  ) : (
                    <ChevronDownIcon
                      size={18}
                      color={isDark ? "#9B9B9B" : "#787774"}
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
                    ? isDark ? "#2F2F2F" : "#E9E9E7"
                    : isDark ? "#252525" : "#F7F6F3",
                  borderColor: inputBorder,
                },
              ]}
            >
              {isCaseTaskSearchOpen ? (
                <XIcon size={18} color={isDark ? "#E3E3E3" : "#37352F"} />
              ) : (
                <SearchIcon size={18} color={isDark ? "#9B9B9B" : "#787774"} />
              )}
            </TouchableOpacity>
          </HStack>

          {/* Expandable Status Filter Panel */}
          {isCaseTaskFilterPanelOpen && (
            <View style={styles.filterPanelCard}>
              <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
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
                              ? isDark ? "#1D282E" : "#E7F3F8"
                              : inputBg,
                            borderColor: isActive ? "#2383E2" : inputBorder,
                          },
                        ]}
                      >
                        <Text
                          size="xs"
                          weight={isActive ? "bold" : "normal"}
                          style={{
                            color: isActive
                              ? isDark ? "#529CCA" : "#2383E2"
                              : isDark ? "#9B9B9B" : "#787774",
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
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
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
                  color={isDark ? "#9B9B9B" : "#787774"}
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
                  color={isDark ? "#9B9B9B" : "#787774"}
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
                  color={isDark ? "#9B9B9B" : "#787774"}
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
                  color={isDark ? "#9B9B9B" : "#787774"}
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
                <UserIcon size={18} color="#2383E2" />
              </HStack>
              <Text size="sm" weight="semibold">
                {lawyerProfile.name}
              </Text>
              <Text size="xs" subtle>
                Тел: {lawyerProfile.phone ?? "Не вказано"} •{" "}
                {lawyerProfile.email ?? "Не вказано"}
              </Text>

              <HStack space="xs" style={styles.actionButtonsRow}>
                <Button
                  size="xs"
                  action="primary"
                  style={styles.flex1}
                  onPress={() => {
                    if (onOpenChat) {
                      onOpenChat(
                        currentCase.clientId || user?.id || "",
                        currentCase.id
                      );
                    } else {
                      toast.info("Чат", "Перехід у розділ повідомлень");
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
                  onPress={() => {
                    if (!lawyerProfile.email) return;
                    Linking.openURL(`mailto:${lawyerProfile.email}`).catch(() =>
                      toast.error("Помилка", "Не вдалося відкрити поштовий клієнт")
                    );
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <MailIcon
                      size={14}
                      color={isDark ? "#D4D4D4" : "#37352F"}
                    />
                    <ButtonText>Email</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  action="default"
                  style={styles.flex1}
                  onPress={() => {
                    if (!lawyerProfile.phone) return;
                    Linking.openURL(`tel:${lawyerProfile.phone}`).catch(() =>
                      toast.error("Помилка", "Не вдалося здійснити дзвінок")
                    );
                  }}
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <PhoneIcon
                      size={14}
                      color={isDark ? "#D4D4D4" : "#37352F"}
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
                  <UserIcon size={20} color="#2383E2" />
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
                        currentCase.clientId || user?.id || "",
                        currentCase.id
                      );
                    } else {
                      toast.info("Чат", "Перехід у розділ повідомлень");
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
                        toast.error("Помилка", "Не вдалося відкрити поштовий клієнт")
                    )
                  }
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <MailIcon
                      size={14}
                      color={isDark ? "#D4D4D4" : "#37352F"}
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
                        toast.error("Помилка", "Не вдалося здійснити дзвінок")
                    )
                  }
                >
                  <HStack space="2xs" style={styles.alignCenter}>
                    <PhoneIcon
                      size={14}
                      color={isDark ? "#D4D4D4" : "#37352F"}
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
                backgroundColor: isDark ? "#372E20" : "#FBF3DB",
                borderColor: isDark ? "#4B3F2B" : "#EEDCA3",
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
                          backgroundColor: isDark ? "#372E20" : "#FBF3DB",
                          borderLeftColor: isDark ? "#CB912F" : "#CB912F",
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
                          <EditIcon size={14} color="#2383E2" />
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
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      {/* Top Header: Left = "Всі провадження (X) ▼" OR Sliding Search Input; Right = Circular Search / X Button */}
      <HStack space="xs" style={[styles.justifyBetween, styles.mb4]}>
        {isCaseSearchOpen ? (
          <HStack
            space="xs"
            style={[
              styles.slidingSearchBar,
              {
                backgroundColor: isDark ? "#252525" : "#F7F6F3",
                borderColor: "#2383E2",
              },
            ]}
          >
            <SearchIcon size={16} color={isDark ? "#9B9B9B" : "#787774"} />
            <TextInput
              autoFocus
              placeholder="Пошук за номером, назвою чи клієнтом..."
              placeholderTextColor={isDark ? "#6B6B6B" : "#9B9A97"}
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
                  color={isDark ? "#9B9B9B" : "#787774"}
                />
              ) : (
                <ChevronDownIcon
                  size={18}
                  color={isDark ? "#9B9B9B" : "#787774"}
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
                ? isDark ? "#2F2F2F" : "#E9E9E7"
                : isDark ? "#252525" : "#F7F6F3",
              borderColor: inputBorder,
            },
          ]}
        >
          {isCaseSearchOpen ? (
            <XIcon size={18} color={isDark ? "#E3E3E3" : "#37352F"} />
          ) : (
            <SearchIcon size={18} color={isDark ? "#9B9B9B" : "#787774"} />
          )}
        </TouchableOpacity>
      </HStack>

      {/* Expandable Status Filter Panel (Only status chips, search is separate) */}
      {isFilterPanelOpen && (
        <View style={styles.filterPanelCard}>
          <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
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
                          ? isDark ? "#1D282E" : "#E7F3F8"
                          : inputBg,
                        borderColor: isActive ? "#2383E2" : inputBorder,
                      },
                    ]}
                  >
                    <Text
                      size="xs"
                      weight={isActive ? "bold" : "normal"}
                      style={{
                        color: isActive
                          ? isDark ? "#529CCA" : "#2383E2"
                          : isDark ? "#9B9B9B" : "#787774",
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
    backgroundColor: "#2383E215",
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
    color: "#787774",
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
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 8,
  },
  itemCountBadge: {
    backgroundColor: "#E9E9E718",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  itemCountText: {
    color: "#9B9A97",
  },
  docRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#DFDFDC50",
  },
  clientSectionCard: {
    padding: 14,
    marginBottom: 14,
  },
  clientIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#2383E220",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 0,
  },
  paleYellowNotesCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 8,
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
    borderRadius: 8,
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
