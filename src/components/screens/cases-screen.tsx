import { ScreenTransition } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { CaseDocument, CaseItem, HearingItem, InvoiceItem } from "@/data/mock-data";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { AddCaseNoteScreen } from "./cases/add-case-note-screen";
import { AddCaseTaskScreen } from "./cases/add-case-task-screen";
import { AddHearingScreen } from "./cases/add-hearing-screen";
import {
  CaseDetailScreen,
  CaseSectionTab,
} from "./cases/case-detail-screen";
import { CaseDocFormScreen } from "./cases/case-doc-form-screen";
import { CaseDocsScreen } from "./cases/case-docs-screen";
import { CaseHearingsScreen } from "./cases/case-hearings-screen";
import { CaseInvoicesScreen } from "./cases/case-invoices-screen";
import { CaseStateHistoryScreen } from "./cases/case-state-history-screen";
import { CaseTaskDetailScreen } from "./cases/case-task-detail-screen";
import { CaseTasksScreen } from "./cases/case-tasks-screen";
import { CasesListScreen } from "./cases/cases-list-screen";
import { CreateCaseScreen } from "./cases/create-case-screen";
import { CreateInvoiceScreen } from "./cases/create-invoice-screen";
import { EditCaseNoteScreen } from "./cases/edit-case-note-screen";
import { EditCaseScreen } from "./cases/edit-case-screen";
import { EditCaseStateScreen } from "./cases/edit-case-state-screen";
import { EditCaseTaskScreen } from "./cases/edit-case-task-screen";
import { EditHearingScreen } from "./cases/edit-hearing-screen";
import { EditInvoiceScreen } from "./cases/edit-invoice-screen";
import { HearingDetailScreen } from "./cases/hearing-detail-screen";
import { InvoiceDetailScreen } from "./cases/invoice-detail-screen";
import { LawyerDetailScreen } from "./cases/lawyer-detail-screen";

export interface CaseNavState {
  caseId: string | null;
  caseTitle: string | null;
  caseNumber: string | null;
  subScreen: CaseSectionTab | null;
  detailType?: "hearing" | "invoice" | "task" | null;
  formTitle?: string | null;
  formRightAction?: "confirm" | "none";
  canEditTask?: boolean;
}

interface CasesScreenProps {
  onOpenChat?: (
    clientId: string,
    caseId: string,
    subScreen?: CaseSectionTab | null
  ) => void;
  onOpenClientDetail?: (clientId: string, caseId: string) => void;
  initialSelectedCaseId?: string | null;
  initialSubScreen?: CaseSectionTab | null;
  initialSelectedInvoiceId?: string | null;
  initialSelectedHearingId?: string | null;
  initialSelectedTaskId?: string | null;
  onCaseNavChange?: (nav: CaseNavState) => void;
  activeCaseNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

export function CasesScreen({
  onOpenChat,
  onOpenClientDetail,
  initialSelectedCaseId,
  initialSubScreen,
  initialSelectedInvoiceId,
  initialSelectedHearingId,
  initialSelectedTaskId,
  onCaseNavChange,
  activeCaseNavRef,
  headerActionRef,
}: CasesScreenProps) {
  const {
    cases,
    archivedCases,
    archivedCasesCount,
    isLoadingArchive,
    loadArchivedCases,
    invoices,
    deleteCase,
    deleteNoteInCase,
  } = useAppData();
  const { role, user, lawyerProfile } = useRole();

  const allCases = useMemo(
    () => [...cases, ...archivedCases],
    [cases, archivedCases]
  );

  const displayCases =
    role === "client"
      ? cases.filter(
          (c) =>
            !user?.id ||
            c.clientId === user.id ||
            c.clientIds.includes(user.id)
        )
      : cases;

  const displayArchivedCases =
    role === "client"
      ? archivedCases.filter(
          (c) =>
            !user?.id ||
            c.clientId === user.id ||
            c.clientIds.includes(user.id)
        )
      : archivedCases;

  // Navigation state
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(() => {
    if (initialSelectedCaseId) {
      return allCases.find((c) => c.id === initialSelectedCaseId) ?? null;
    }
    return null;
  });
  const [activeCaseSubScreen, setActiveCaseSubScreen] =
    useState<CaseSectionTab | null>(() =>
      initialSelectedCaseId ? (initialSubScreen ?? null) : null
    );
  const [selectedHearing, setSelectedHearing] = useState<HearingItem | null>(
    () => {
      if (initialSelectedCaseId && initialSelectedHearingId) {
        const target = allCases.find((c) => c.id === initialSelectedCaseId);
        return (
          target?.hearings.find((h) => h.id === initialSelectedHearingId) ??
          null
        );
      }
      return null;
    }
  );
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(
    () => {
      if (initialSelectedCaseId && initialSelectedInvoiceId) {
        return (
          invoices.find((inv) => inv.id === initialSelectedInvoiceId) ?? null
        );
      }
      return null;
    }
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(() =>
    initialSelectedCaseId && initialSelectedTaskId
      ? initialSelectedTaskId
      : null
  );

  // Active form flags
  const [isCreateCaseOpen, setIsCreateCaseOpen] = useState(false);
  const [isEditCaseOpen, setIsEditCaseOpen] = useState(false);
  const [isEditStateOpen, setIsEditStateOpen] = useState(false);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const [isProposeTaskOpen, setIsProposeTaskOpen] = useState(false);
  const [proposeTaskStep, setProposeTaskStep] = useState<1 | 2>(1);
  const proposeTaskBackRef = useRef<(() => boolean) | null>(null);
  const [isEditTaskOpen, setIsEditTaskOpen] = useState(false);
  const [isAddHearingOpen, setIsAddHearingOpen] = useState(false);
  const [isEditHearingOpen, setIsEditHearingOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isEditInvoiceOpen, setIsEditInvoiceOpen] = useState(false);
  const [isAddDocOpen, setIsAddDocOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<CaseDocument | null>(null);
  const formSubmitRef = useRef<(() => void) | null>(null);

  const handleDeleteCase = useCallback(
    (caseId: string) => {
      Alert.alert(
        "Видалити справу?",
        "Справу буде переміщено в архів (Soft Delete).",
        [
          { text: "Скасувати", style: "cancel" },
          {
            text: "Видалити",
            style: "destructive",
            onPress: () => {
              deleteCase(caseId);
              setIsEditCaseOpen(false);
              setSelectedCase(null);
              toast.success("Видалено", "Справу видалено.");
            },
          },
        ]
      );
    },
    [deleteCase]
  );

  const handleDeleteNote = useCallback(
    (caseId: string, noteId: string) => {
      Alert.alert(
        "Видалити нотатку?",
        "Нотатку буде приховано (Soft Delete).",
        [
          { text: "Скасувати", style: "cancel" },
          {
            text: "Видалити",
            style: "destructive",
            onPress: () => {
              deleteNoteInCase(caseId, noteId);
              setEditingNote(null);
              toast.success("Видалено", "Нотатку видалено.");
            },
          },
        ]
      );
    },
    [deleteNoteInCase]
  );

  // Compute active form title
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
  } else if (isAddDocOpen) {
    activeFormTitle = "Нове посилання";
  } else if (editingDoc) {
    activeFormTitle = "Редагувати посилання";
  } else if (isAddHearingOpen) {
    activeFormTitle = "Нове засідання";
  } else if (isEditHearingOpen) {
    activeFormTitle = "Редагувати засідання";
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
    if (!onCaseNavChange) return;
    let detailType: "hearing" | "invoice" | "task" | null = null;
    if (selectedHearing) {
      detailType = "hearing";
    } else if (selectedInvoice) {
      detailType = "invoice";
    } else if (selectedTaskId) {
      detailType = "task";
    }
    const currentSelectedCase = selectedCase
      ? allCases.find((c) => c.id === selectedCase.id) ?? selectedCase
      : null;
    const selectedTask = selectedTaskId
      ? currentSelectedCase?.tasks.find((t) => t.id === selectedTaskId) ?? null
      : null;
    const canEditTask =
      (role === "lawyer" && !selectedTask?.proposedByClient) ||
      (role === "client" && selectedTask?.status === "Чернетка");

    onCaseNavChange({
      caseId: selectedCase ? selectedCase.id : null,
      caseTitle: selectedCase ? selectedCase.title : null,
      caseNumber: selectedCase ? selectedCase.caseNumber : null,
      subScreen: activeCaseSubScreen,
      detailType,
      formTitle: activeFormTitle,
      formRightAction:
        activeFormTitle && !(isProposeTaskOpen && proposeTaskStep === 2)
          ? "confirm"
          : "none",
      canEditTask,
    });
  }, [
    allCases,
    role,
    selectedCase,
    activeCaseSubScreen,
    selectedHearing,
    selectedInvoice,
    selectedTaskId,
    activeFormTitle,
    isProposeTaskOpen,
    proposeTaskStep,
    onCaseNavChange,
  ]);

  // Provide back handler to parent
  useEffect(() => {
    if (!activeCaseNavRef) return;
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
      if (isAddDocOpen) {
        setIsAddDocOpen(false);
        return true;
      }
      if (editingDoc) {
        setEditingDoc(null);
        return true;
      }
      if (isAddHearingOpen) {
        setIsAddHearingOpen(false);
        return true;
      }
      if (isEditHearingOpen) {
        setIsEditHearingOpen(false);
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
        if (proposeTaskBackRef.current?.()) {
          return true;
        }
        setProposeTaskStep(1);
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
  }, [
    isCreateCaseOpen,
    isEditCaseOpen,
    isEditStateOpen,
    isAddNoteOpen,
    editingNote,
    isAddDocOpen,
    editingDoc,
    isAddHearingOpen,
    isEditHearingOpen,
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
      headerActionRef.current = () => formSubmitRef.current?.();
      return;
    }

    if (!selectedCase) {
      headerActionRef.current = () => setIsCreateCaseOpen(true);
      return;
    }

    if (!activeCaseSubScreen) {
      headerActionRef.current = () => setIsEditCaseOpen(true);
      return;
    }

    if (activeCaseSubScreen === "docs") {
      headerActionRef.current = () => setIsAddDocOpen(true);
      return;
    }

    if (activeCaseSubScreen === "hearings") {
      headerActionRef.current = selectedHearing
        ? () => setIsEditHearingOpen(true)
        : () => setIsAddHearingOpen(true);
      return;
    }

    if (activeCaseSubScreen === "invoices") {
      headerActionRef.current = selectedInvoice
        ? () => setIsEditInvoiceOpen(true)
        : () => setIsCreateInvoiceOpen(true);
      return;
    }

    if (activeCaseSubScreen === "tasks") {
      const currentSelectedCase =
        allCases.find((c) => c.id === selectedCase.id) ?? selectedCase;
      const selectedTask = selectedTaskId
        ? currentSelectedCase.tasks.find((t) => t.id === selectedTaskId) ?? null
        : null;
      const canEditTask =
        (role === "lawyer" && !selectedTask?.proposedByClient) ||
        (role === "client" && selectedTask?.status === "Чернетка");
      headerActionRef.current = selectedTaskId
        ? canEditTask
          ? () => setIsEditTaskOpen(true)
          : null
        : () => {
            setProposeTaskStep(1);
            setIsProposeTaskOpen(true);
          };
      return;
    }

    headerActionRef.current = null;
  }, [
    allCases,
    role,
    headerActionRef,
    activeFormTitle,
    selectedCase,
    activeCaseSubScreen,
    selectedHearing,
    selectedInvoice,
    selectedTaskId,
  ]);

  const screenKey = isCreateCaseOpen
    ? "case-create"
    : selectedCase
      ? [
          "case",
          selectedCase.id,
          isEditCaseOpen ? "edit" : "",
          isEditStateOpen ? "edit-state" : "",
          isAddNoteOpen ? "add-note" : "",
          editingNote ? `edit-note-${editingNote.id}` : "",
          isAddHearingOpen ? "add-hearing" : "",
          isEditHearingOpen ? "edit-hearing" : "",
          isCreateInvoiceOpen ? "create-invoice" : "",
          isEditInvoiceOpen ? "edit-invoice" : "",
          isProposeTaskOpen ? "add-task" : "",
          isEditTaskOpen ? "edit-task" : "",
          isAddDocOpen ? "add-doc" : "",
          editingDoc ? `edit-doc-${editingDoc.id}` : "",
          activeCaseSubScreen ?? "detail",
          selectedHearing ? `hearing-${selectedHearing.id}` : "",
          selectedInvoice ? `invoice-${selectedInvoice.id}` : "",
          selectedTaskId ? `task-${selectedTaskId}` : "",
        ]
          .filter(Boolean)
          .join(":")
      : "cases-list";

  const screenDepth = isCreateCaseOpen
    ? 1
    : !selectedCase
      ? 0
      : isEditHearingOpen || isEditInvoiceOpen || isEditTaskOpen
        ? 4
        : selectedHearing ||
            selectedInvoice ||
            selectedTaskId ||
            isAddHearingOpen ||
            isCreateInvoiceOpen ||
            isProposeTaskOpen ||
            isAddDocOpen ||
            Boolean(editingDoc)
          ? 3
          : activeCaseSubScreen ||
              isEditCaseOpen ||
              isEditStateOpen ||
              isAddNoteOpen ||
              Boolean(editingNote)
            ? 2
            : 1;

  const renderScreen = () => {
  // 1. CREATE CASE
  if (isCreateCaseOpen) {
    return (
      <CreateCaseScreen
        submitRef={formSubmitRef}
        onSuccess={() => setIsCreateCaseOpen(false)}
      />
    );
  }

  // 2. CASE DETAIL & SUB-SCREENS
  if (selectedCase) {
    const currentCase =
      allCases.find((c) => c.id === selectedCase.id) ?? selectedCase;
    const caseInvoices = invoices.filter(
      (inv) => inv.caseId === currentCase.id
    );

    if (isEditCaseOpen) {
      return (
        <EditCaseScreen
          caseItem={currentCase}
          submitRef={formSubmitRef}
          onDelete={
            role === "lawyer"
              ? () => handleDeleteCase(currentCase.id)
              : undefined
          }
          onSaved={(updated) => {
            setSelectedCase((prev) => (prev ? { ...prev, ...updated } : null));
            setIsEditCaseOpen(false);
          }}
        />
      );
    }

    if (isEditStateOpen) {
      return (
        <EditCaseStateScreen
          caseId={currentCase.id}
          initialStateText={currentCase.currentPublicState}
          submitRef={formSubmitRef}
          onSaved={(nextState) => {
            setSelectedCase((prev) =>
              prev ? { ...prev, currentPublicState: nextState } : null
            );
            setIsEditStateOpen(false);
          }}
        />
      );
    }

    if (isAddNoteOpen) {
      return (
        <AddCaseNoteScreen
          caseId={currentCase.id}
          submitRef={formSubmitRef}
          onSuccess={() => setIsAddNoteOpen(false)}
        />
      );
    }

    if (editingNote) {
      return (
        <EditCaseNoteScreen
          caseId={currentCase.id}
          note={editingNote}
          submitRef={formSubmitRef}
          onDelete={
            role === "lawyer"
              ? () => handleDeleteNote(currentCase.id, editingNote.id)
              : undefined
          }
          onDone={() => setEditingNote(null)}
        />
      );
    }

    if (isAddHearingOpen) {
      return (
        <AddHearingScreen
          caseId={currentCase.id}
          submitRef={formSubmitRef}
          onSuccess={() => setIsAddHearingOpen(false)}
        />
      );
    }

    if (isEditHearingOpen && selectedHearing) {
      const currentHearing =
        currentCase.hearings.find((h) => h.id === selectedHearing.id) ??
        selectedHearing;
      return (
        <EditHearingScreen
          caseId={currentCase.id}
          hearing={currentHearing}
          role={role}
          submitRef={formSubmitRef}
          onSaved={(updated) => {
            setSelectedHearing((prev) =>
              prev ? { ...prev, ...updated } : null
            );
            setIsEditHearingOpen(false);
          }}
          onDeleted={() => {
            setIsEditHearingOpen(false);
            setSelectedHearing(null);
          }}
        />
      );
    }

    if (isCreateInvoiceOpen) {
      return (
        <CreateInvoiceScreen
          caseId={currentCase.id}
          clientName={currentCase.clientName}
          caseClients={currentCase.clients}
          submitRef={formSubmitRef}
          onSuccess={() => setIsCreateInvoiceOpen(false)}
        />
      );
    }

    if (isEditInvoiceOpen && selectedInvoice) {
      const currentInvoice =
        invoices.find((i) => i.id === selectedInvoice.id) ?? selectedInvoice;
      return (
        <EditInvoiceScreen
          invoice={currentInvoice}
          role={role}
          submitRef={formSubmitRef}
          onSaved={(updated) => {
            setSelectedInvoice((prev) =>
              prev ? { ...prev, ...updated } : null
            );
            setIsEditInvoiceOpen(false);
          }}
          onDeleted={() => {
            setIsEditInvoiceOpen(false);
            setSelectedInvoice(null);
          }}
        />
      );
    }

    if (isProposeTaskOpen) {
      return (
        <AddCaseTaskScreen
          caseId={currentCase.id}
          role={role}
          submitRef={formSubmitRef}
          backRef={proposeTaskBackRef}
          onStepChange={setProposeTaskStep}
          onSuccess={() => {
            setProposeTaskStep(1);
            setIsProposeTaskOpen(false);
          }}
        />
      );
    }

    if (isEditTaskOpen && selectedTaskId) {
      const currentTask = currentCase.tasks.find(
        (t) => t.id === selectedTaskId
      );
      if (currentTask) {
        return (
          <EditCaseTaskScreen
            caseId={currentCase.id}
            task={currentTask}
            role={role}
            submitRef={formSubmitRef}
            onSaved={() => setIsEditTaskOpen(false)}
            onDeleted={() => {
              setIsEditTaskOpen(false);
              setSelectedTaskId(null);
            }}
          />
        );
      }
    }

    if (isAddDocOpen) {
      return (
        <CaseDocFormScreen
          caseId={currentCase.id}
          submitRef={formSubmitRef}
          onSaved={() => setIsAddDocOpen(false)}
        />
      );
    }

    if (editingDoc) {
      return (
        <CaseDocFormScreen
          caseId={currentCase.id}
          doc={editingDoc}
          submitRef={formSubmitRef}
          onSaved={() => setEditingDoc(null)}
          onDeleted={() => setEditingDoc(null)}
        />
      );
    }

    if (activeCaseSubScreen === "lawyerProfile") {
      return (
        <LawyerDetailScreen
          lawyer={lawyerProfile}
          cases={displayCases}
          onOpenChat={
            onOpenChat
              ? () =>
                  onOpenChat(
                    user?.id || currentCase.clientId || "",
                    currentCase.id,
                    "lawyerProfile"
                  )
              : undefined
          }
          onOpenCaseDetail={(caseId) => {
            const target = allCases.find((c) => c.id === caseId);
            if (target) {
              setSelectedCase(target);
              setActiveCaseSubScreen(null);
            }
          }}
        />
      );
    }

    if (activeCaseSubScreen === "stateHistory") {
      return <CaseStateHistoryScreen caseItem={currentCase} />;
    }

    if (activeCaseSubScreen === "docs") {
      return (
        <CaseDocsScreen
          caseItem={currentCase}
          role={role}
          onAddDoc={() => setIsAddDocOpen(true)}
          onEditDoc={setEditingDoc}
        />
      );
    }

    if (selectedHearing) {
      const currentHearing =
        currentCase.hearings.find((h) => h.id === selectedHearing.id) ??
        selectedHearing;
      return <HearingDetailScreen hearing={currentHearing} />;
    }

    if (activeCaseSubScreen === "hearings") {
      return (
        <CaseHearingsScreen
          caseItem={currentCase}
          onSelectHearing={setSelectedHearing}
        />
      );
    }

    if (selectedInvoice) {
      const currentInvoice =
        invoices.find((i) => i.id === selectedInvoice.id) ?? selectedInvoice;
      return (
        <InvoiceDetailScreen invoice={currentInvoice} caseItem={currentCase} />
      );
    }

    if (activeCaseSubScreen === "invoices") {
      return (
        <CaseInvoicesScreen
          invoices={caseInvoices}
          onSelectInvoice={setSelectedInvoice}
        />
      );
    }

    if (activeCaseSubScreen === "tasks" && selectedTaskId) {
      const taskItem = currentCase.tasks.find((t) => t.id === selectedTaskId);
      if (taskItem) {
        return <CaseTaskDetailScreen caseItem={currentCase} task={taskItem} />;
      }
    }

    if (activeCaseSubScreen === "tasks") {
      return (
        <CaseTasksScreen
          caseId={currentCase.id}
          tasks={currentCase.tasks}
          role={role}
          onSelectTask={setSelectedTaskId}
        />
      );
    }

    return (
      <CaseDetailScreen
        caseItem={currentCase}
        invoicesCount={caseInvoices.length}
        onSelectSubScreen={setActiveCaseSubScreen}
        onEditPublicState={() => setIsEditStateOpen(true)}
        onAddNote={() => setIsAddNoteOpen(true)}
        onEditNote={setEditingNote}
        onOpenChat={onOpenChat}
        onOpenClientDetail={onOpenClientDetail}
      />
    );
  }

  // 3. CASES LIST
  return (
    <CasesListScreen
      cases={displayCases}
      archivedCases={displayArchivedCases}
      archivedCasesCount={archivedCasesCount}
      isLoadingArchive={isLoadingArchive}
      onLoadArchivedCases={loadArchivedCases}
      role={role}
      onSelectCase={setSelectedCase}
    />
  );
  };

  return (
    <ScreenTransition group="cases" depth={screenDepth} screenKey={screenKey}>
      {renderScreen()}
    </ScreenTransition>
  );
}
