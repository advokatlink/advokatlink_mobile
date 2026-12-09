import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { CaseItem, HearingItem, InvoiceItem } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { AddCaseNoteScreen } from "./cases/add-case-note-screen";
import { AddCaseTaskScreen } from "./cases/add-case-task-screen";
import { AddHearingScreen } from "./cases/add-hearing-screen";
import {
  CaseDetailScreen,
  CaseSectionTab,
} from "./cases/case-detail-screen";
import { CaseDocsScreen } from "./cases/case-docs-screen";
import { CaseHearingsScreen } from "./cases/case-hearings-screen";
import { CaseInvoicesScreen } from "./cases/case-invoices-screen";
import { CaseTaskDetailScreen } from "./cases/case-task-detail-screen";
import { CaseTasksScreen } from "./cases/case-tasks-screen";
import { CasesListScreen } from "./cases/cases-list-screen";
import { CreateCaseScreen } from "./cases/create-case-screen";
import { CreateInvoiceScreen } from "./cases/create-invoice-screen";
import { EditCaseNoteScreen } from "./cases/edit-case-note-screen";
import { EditCaseScreen } from "./cases/edit-case-screen";
import { EditCaseStateScreen } from "./cases/edit-case-state-screen";
import { EditCaseTaskScreen } from "./cases/edit-case-task-screen";
import { EditInvoiceScreen } from "./cases/edit-invoice-screen";
import { HearingDetailScreen } from "./cases/hearing-detail-screen";
import { InvoiceDetailScreen } from "./cases/invoice-detail-screen";

export interface CaseNavState {
  caseId: string | null;
  caseTitle: string | null;
  caseNumber: string | null;
  subScreen: CaseSectionTab | null;
  detailType?: "hearing" | "invoice" | "task" | null;
  formTitle?: string | null;
  formRightAction?: "delete" | "none";
}

interface CasesScreenProps {
  onOpenChat?: (clientId: string, caseId: string) => void;
  onOpenClientDetail?: (clientId: string, caseId: string) => void;
  initialSelectedCaseId?: string | null;
  onCaseNavChange?: (nav: CaseNavState) => void;
  activeCaseNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

export function CasesScreen({
  onOpenChat,
  onOpenClientDetail,
  initialSelectedCaseId,
  onCaseNavChange,
  activeCaseNavRef,
  headerActionRef,
}: CasesScreenProps) {
  const {
    cases,
    archivedCases,
    isLoadingArchive,
    loadArchivedCases,
    invoices,
    deleteCase,
    deleteNoteInCase,
  } = useAppData();
  const { role, user } = useRole();

  const allCases = [...cases, ...archivedCases];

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
    useState<CaseSectionTab | null>(null);
  const [selectedHearing, setSelectedHearing] = useState<HearingItem | null>(
    null
  );
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(
    null
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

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
  const [isEditTaskOpen, setIsEditTaskOpen] = useState(false);
  const [isAddHearingOpen, setIsAddHearingOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isEditInvoiceOpen, setIsEditInvoiceOpen] = useState(false);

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
    if (!onCaseNavChange) return;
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
      formRightAction:
        (isEditCaseOpen || Boolean(editingNote)) && role === "lawyer"
          ? "delete"
          : "none",
    });
  }, [
    selectedCase,
    activeCaseSubScreen,
    selectedHearing,
    selectedInvoice,
    selectedTaskId,
    activeFormTitle,
    isEditCaseOpen,
    editingNote,
    role,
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
      if (isEditCaseOpen && selectedCase && role === "lawyer") {
        headerActionRef.current = () => handleDeleteCase(selectedCase.id);
      } else if (editingNote && selectedCase && role === "lawyer") {
        headerActionRef.current = () =>
          handleDeleteNote(selectedCase.id, editingNote.id);
      } else {
        headerActionRef.current = null;
      }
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

    if (activeCaseSubScreen === "hearings") {
      headerActionRef.current = selectedHearing
        ? null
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
      headerActionRef.current = selectedTaskId
        ? () => setIsEditTaskOpen(true)
        : () => setIsProposeTaskOpen(true);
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
    isEditCaseOpen,
    editingNote,
    role,
    handleDeleteCase,
    handleDeleteNote,
  ]);

  // 1. CREATE CASE
  if (isCreateCaseOpen) {
    return <CreateCaseScreen onSuccess={() => setIsCreateCaseOpen(false)} />;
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
          onCancel={() => setIsEditStateOpen(false)}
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
          onCancel={() => setIsAddNoteOpen(false)}
          onSuccess={() => setIsAddNoteOpen(false)}
        />
      );
    }

    if (editingNote) {
      return (
        <EditCaseNoteScreen
          caseId={currentCase.id}
          note={editingNote}
          onDone={() => setEditingNote(null)}
        />
      );
    }

    if (isAddHearingOpen) {
      return (
        <AddHearingScreen
          caseId={currentCase.id}
          onCancel={() => setIsAddHearingOpen(false)}
          onSuccess={() => setIsAddHearingOpen(false)}
        />
      );
    }

    if (isCreateInvoiceOpen) {
      return (
        <CreateInvoiceScreen
          caseId={currentCase.id}
          clientName={currentCase.clientName}
          caseClients={currentCase.clients}
          onCancel={() => setIsCreateInvoiceOpen(false)}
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
          onCancel={() => setIsEditInvoiceOpen(false)}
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
          onCancel={() => setIsProposeTaskOpen(false)}
          onSuccess={() => setIsProposeTaskOpen(false)}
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
            onCancel={() => setIsEditTaskOpen(false)}
            onSaved={() => setIsEditTaskOpen(false)}
            onDeleted={() => {
              setIsEditTaskOpen(false);
              setSelectedTaskId(null);
            }}
          />
        );
      }
    }

    if (activeCaseSubScreen === "docs") {
      return (
        <CaseDocsScreen
          caseItem={currentCase}
          role={role}
          onDriveUrlChanged={(url) =>
            setSelectedCase((prev) =>
              prev ? { ...prev, googleDriveFolderUrl: url } : null
            )
          }
        />
      );
    }

    if (selectedHearing) {
      return (
        <HearingDetailScreen
          caseId={currentCase.id}
          hearing={selectedHearing}
          role={role}
          onDeleted={() => setSelectedHearing(null)}
        />
      );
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
      isLoadingArchive={isLoadingArchive}
      onLoadArchivedCases={loadArchivedCases}
      role={role}
      onSelectCase={setSelectedCase}
    />
  );
}
