import { toast } from "@/context/toast-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { useRole } from "@/context/role-context";
import {
  CaseItem,
  CaseNote,
  ClientContact,
  HearingItem,
  INITIAL_CASES,
  INITIAL_CLIENTS,
  INITIAL_INVOICES,
  INITIAL_SERVICES,
  INITIAL_TIMELINE_EVENTS,
  InvoiceItem,
  InvoiceStatus,
  ServiceItem,
  TaskItem,
  TimelineEvent,
} from "@/data/mock-data";
import {
  buildHearingTimestamps,
  CASE_STATUS_TO_DB,
  CASE_STATUS_TO_UI,
  CASE_TYPE_TO_DB,
  CASE_TYPE_TO_UI,
  formatIsoDateTime,
  HEARING_FORMAT_TO_DB,
  HEARING_STATUS_TO_DB,
  INVOICE_STATUS_TO_DB,
  mapDocumentRow,
  mapHearingRow,
  mapInvoiceRow,
  mapMessageRow,
  mapNoteRow,
  mapServiceRow,
  mapTaskRow,
  mapTimelineRow,
  SERVICE_CATEGORY_TO_DB,
  TASK_STATUS_TO_DB,
} from "@/lib/mappers";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type DbTables = Database["public"]["Tables"];

export interface InviteClientResult {
  inviteCode?: string;
  deepLink?: string;
  otpSent?: boolean;
  otpError?: string | null;
  error?: string;
}

interface WorkspaceSnapshot {
  cases: CaseItem[];
  timeline: TimelineEvent[];
  invoices: InvoiceItem[];
  services: ServiceItem[];
  clients: ClientContact[];
}

interface AppDataContextType {
  cases: CaseItem[];
  timeline: TimelineEvent[];
  invoices: InvoiceItem[];
  services: ServiceItem[];
  clients: ClientContact[];
  isLoadingData: boolean;
  refreshAll: () => Promise<void>;
  updateCasePublicState: (caseId: string, newState: string) => void;
  updateInternalNotes: (caseId: string, newNotes: string) => void;
  addNoteToCase: (caseId: string, noteText: string) => void;
  updateNoteInCase: (caseId: string, noteId: string, newText: string) => void;
  addCase: (newCase: {
    caseNumber: string;
    title: string;
    caseType: "Цивільна" | "Господарська" | "Кримінальна" | "Адміністративна";
    clientId?: string;
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    status?: "В провадженні" | "Зупинено" | "Завершено";
  }) => void;
  updateCase: (caseId: string, updated: Partial<CaseItem>) => void;
  addHearingToCase: (caseId: string, hearing: Omit<HearingItem, "id">) => void;
  updateHearingInCase: (
    caseId: string,
    hearingId: string,
    updated: Partial<HearingItem>
  ) => void;
  proposeTask: (caseId: string, taskTitle: string, dueDate?: string) => void;
  approveTask: (caseId: string, taskId: string) => void;
  updateTaskInCase: (
    caseId: string,
    taskId: string,
    updated: Partial<TaskItem>
  ) => void;
  createInvoice: (invoiceData: {
    caseId: string;
    clientName: string;
    amount: number;
    serviceTitle: string;
    dueDate?: string;
    number?: string;
    status?: InvoiceStatus;
    iban?: string;
  }) => void;
  updateInvoice: (invoiceId: string, updated: Partial<InvoiceItem>) => void;
  markInvoicePaid: (invoiceId: string) => void;
  cancelInvoice: (invoiceId: string) => void;
  sendMessage: (
    clientId: string,
    text: string,
    senderRole: "lawyer" | "client"
  ) => void;
  markDialogRead: (clientId: string) => void;
  addClient: (client: {
    name: string;
    phone: string;
    email: string;
    activeCaseNumber?: string;
  }) => Promise<InviteClientResult>;
  manageClientAccess: (
    clientId: string,
    action: "block" | "restore"
  ) => Promise<{ error?: string }>;
  addService: (service: Omit<ServiceItem, "id">) => void;
  updateService: (id: string, updated: Partial<ServiceItem>) => void;
  deleteCase: (caseId: string) => void;
  deleteNoteInCase: (caseId: string, noteId: string) => void;
  deleteHearingInCase: (caseId: string, hearingId: string) => void;
  deleteTaskInCase: (caseId: string, taskId: string) => void;
  deleteInvoice: (invoiceId: string) => void;
  deleteService: (serviceId: string) => void;
}

const AppDataContext = createContext<AppDataContextType | null>(null);

const EMPTY_SNAPSHOT: WorkspaceSnapshot = {
  cases: [],
  timeline: [],
  invoices: [],
  services: [],
  clients: [],
};

async function fetchWorkspaceSnapshot(
  workspaceId: string,
  userId: string,
  role: "lawyer" | "client"
): Promise<WorkspaceSnapshot> {
  const [
    membersRes,
    profilesRes,
    casesRes,
    notesRes,
    docsRes,
    hearingsRes,
    tasksRes,
    invoicesRes,
    servicesRes,
    messagesRes,
    timelineRes,
  ] = await Promise.all([
    supabase
      .from("workspace_members")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true),
    supabase.from("profiles").select("*"),
    supabase
      .from("cases")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    role === "lawyer"
      ? supabase
          .from("case_notes")
          .select("*")
          .eq("workspace_id", workspaceId)
          .eq("is_active", true)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as DbTables["case_notes"]["Row"][], error: null }),
    supabase
      .from("case_documents")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("hearings")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("starts_at", { ascending: true }),
    supabase
      .from("tasks")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("issued_date", { ascending: false }),
    supabase
      .from("services_catalog")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("messages")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("timeline_events")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const members = membersRes.data ?? [];
  const profiles = profilesRes.data ?? [];
  const caseRows = casesRes.data ?? [];
  const noteRows = notesRes.data ?? [];
  const docRows = docsRes.data ?? [];
  const hearingRows = hearingsRes.data ?? [];
  const taskRows = tasksRes.data ?? [];
  const invoiceRows = invoicesRes.data ?? [];
  const serviceRows = servicesRes.data ?? [];
  const messageRows = messagesRes.data ?? [];
  const timelineRows = timelineRes.data ?? [];

  const profileMap = new Map<string, DbTables["profiles"]["Row"]>(
    profiles.map((p) => [p.id, p])
  );
  const caseMap = new Map<string, DbTables["cases"]["Row"]>(
    caseRows.map((c) => [c.id, c])
  );
  const lawyerIds = new Set(
    members.filter((m) => m.role === "lawyer").map((m) => m.user_id)
  );

  // Group child entities by case_id
  const notesByCase = new Map<string, CaseNote[]>();
  for (const n of noteRows) {
    const arr = notesByCase.get(n.case_id) ?? [];
    arr.push(mapNoteRow(n));
    notesByCase.set(n.case_id, arr);
  }

  const docsByCase = new Map<string, ReturnType<typeof mapDocumentRow>[]>();
  for (const d of docRows) {
    const arr = docsByCase.get(d.case_id) ?? [];
    arr.push(mapDocumentRow(d));
    docsByCase.set(d.case_id, arr);
  }

  const hearingsByCase = new Map<string, HearingItem[]>();
  for (const h of hearingRows) {
    const arr = hearingsByCase.get(h.case_id) ?? [];
    arr.push(mapHearingRow(h));
    hearingsByCase.set(h.case_id, arr);
  }

  const tasksByCase = new Map<string, TaskItem[]>();
  for (const t of taskRows) {
    if (!t.case_id) continue;
    const arr = tasksByCase.get(t.case_id) ?? [];
    arr.push(mapTaskRow(t));
    tasksByCase.set(t.case_id, arr);
  }

  const invoiceCountByCase = new Map<string, number>();
  for (const inv of invoiceRows) {
    if (!inv.case_id) continue;
    invoiceCountByCase.set(
      inv.case_id,
      (invoiceCountByCase.get(inv.case_id) ?? 0) + 1
    );
  }

  const mappedCases: CaseItem[] = caseRows.map((c) => {
    const clientProfile = profileMap.get(c.client_id);
    const notes = notesByCase.get(c.id) ?? [];
    return {
      id: c.id,
      caseNumber: c.case_number,
      title: c.title,
      caseType: CASE_TYPE_TO_UI[c.case_type],
      clientId: c.client_id,
      clientName: clientProfile?.full_name ?? "Клієнт",
      clientPhone: clientProfile?.phone ?? "",
      clientEmail: clientProfile?.email ?? "",
      googleDriveFolderUrl: c.google_drive_folder_url ?? "",
      currentPublicState: c.public_case_state,
      stateUpdatedAt: formatIsoDateTime(c.public_state_updated_at),
      internalNotes: notes.map((n) => n.text).join("\n"),
      notes,
      hearings: hearingsByCase.get(c.id) ?? [],
      tasks: tasksByCase.get(c.id) ?? [],
      linkedServices: [],
      documents: docsByCase.get(c.id) ?? [],
      invoicesCount: invoiceCountByCase.get(c.id) ?? 0,
      status: CASE_STATUS_TO_UI[c.status],
    };
  });

  // Group messages by client_id
  const messagesByClient = new Map<
    string,
    {
      list: ReturnType<typeof mapMessageRow>[];
      unreadForMe: number;
    }
  >();
  for (const m of messageRows) {
    const bucket = messagesByClient.get(m.client_id) ?? {
      list: [],
      unreadForMe: 0,
    };
    bucket.list.push(mapMessageRow(m, lawyerIds, profileMap));
    if (!m.read_at && m.sender_id !== userId) {
      bucket.unreadForMe += 1;
    }
    messagesByClient.set(m.client_id, bucket);
  }

  // Build ClientContact list (for lawyer: all client members; for client: own dialog entry)
  const clientMembers = members.filter((m) => m.role === "client");
  const mappedClients: ClientContact[] = clientMembers.map((m) => {
    const profile = profileMap.get(m.user_id);
    const clientCase = caseRows.find((c) => c.client_id === m.user_id);
    const msgBucket = messagesByClient.get(m.user_id);
    const msgs = msgBucket?.list ?? [];
    const lastMsg = msgs[msgs.length - 1];

    return {
      id: m.user_id,
      name: profile?.full_name ?? "Клієнт",
      phone: profile?.phone ?? "",
      email: profile?.email ?? "",
      activeCaseNumber: clientCase?.case_number ?? "",
      unreadCount: msgBucket?.unreadForMe ?? 0,
      lastMessage: lastMsg?.text ?? "",
      lastMessageTime: lastMsg?.timestamp ?? "",
      messages: msgs,
    };
  });

  return {
    cases: mappedCases,
    timeline: timelineRows.map(mapTimelineRow),
    invoices: invoiceRows.map((inv) =>
      mapInvoiceRow(inv, caseMap, profileMap)
    ),
    services: serviceRows.map(mapServiceRow),
    clients: mappedClients,
  };
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { role, user, workspaceId, isDemoMode } = useRole();
  const queryClient = useQueryClient();

  const isLiveMode = Boolean(
    !isDemoMode && isSupabaseConfigured && workspaceId && user && role
  );

  // Local mock state (used ONLY in Demo Mode)
  const [demoCases, setDemoCases] = useState<CaseItem[]>(INITIAL_CASES);
  const [demoTimeline, setDemoTimeline] = useState<TimelineEvent[]>(
    INITIAL_TIMELINE_EVENTS
  );
  const [demoInvoices, setDemoInvoices] =
    useState<InvoiceItem[]>(INITIAL_INVOICES);
  const [demoServices, setDemoServices] =
    useState<ServiceItem[]>(INITIAL_SERVICES);
  const [demoClients, setDemoClients] =
    useState<ClientContact[]>(INITIAL_CLIENTS);

  const queryKey = ["workspace-data", workspaceId, user?.id, role] as const;

  const { data: liveData, isLoading: isLoadingData } = useQuery({
    queryKey,
    enabled: isLiveMode,
    queryFn: () =>
      fetchWorkspaceSnapshot(
        workspaceId as string,
        user!.id,
        role as "lawyer" | "client"
      ),
  });

  const invalidateWorkspace = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: ["workspace-data", workspaceId],
    });
  }, [queryClient, workspaceId]);

  const refreshAll = useCallback(async () => {
    if (!isLiveMode) return;
    await queryClient.invalidateQueries({
      queryKey: ["workspace-data", workspaceId],
    });
  }, [isLiveMode, queryClient, workspaceId]);

  // Subscribe to Supabase Realtime for live messages and timeline updates
  useEffect(() => {
    if (!isLiveMode || !workspaceId) return;

    const channel = supabase
      .channel(`workspace-${workspaceId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        () => invalidateWorkspace()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "timeline_events",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        () => invalidateWorkspace()
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isLiveMode, workspaceId, invalidateWorkspace]);

  const cases = isLiveMode ? (liveData ?? EMPTY_SNAPSHOT).cases : demoCases;
  const timeline = isLiveMode
    ? (liveData ?? EMPTY_SNAPSHOT).timeline
    : demoTimeline;
  const invoices = isLiveMode
    ? (liveData ?? EMPTY_SNAPSHOT).invoices
    : demoInvoices;
  const services = isLiveMode
    ? (liveData ?? EMPTY_SNAPSHOT).services
    : demoServices;
  const clients = isLiveMode
    ? (liveData ?? EMPTY_SNAPSHOT).clients
    : demoClients;

  // Demo helper
  const addDemoTimelineEvent = (
    event: Omit<TimelineEvent, "id" | "date" | "time">
  ) => {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setDemoTimeline((prev) => [
      { id: `evt-${Date.now()}`, date: dateStr, time: timeStr, ...event },
      ...prev,
    ]);
  };

  const handleDbError = (action: string, error: { message: string } | null) => {
    if (!error) return false;
    console.error(`[supabase] ${action}:`, error.message);
    toast.error("Помилка синхронізації", error.message);
    return true;
  };

  // --- MUTATIONS ---

  const updateCasePublicState = (caseId: string, newState: string) => {
    if (isLiveMode) {
      void supabase
        .from("cases")
        .update({ public_case_state: newState })
        .eq("id", caseId)
        .then(({ error }) => {
          if (!handleDbError("updateCasePublicState", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const nowStr = `${new Date().toISOString().split("T")[0]} ${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, currentPublicState: newState, stateUpdatedAt: nowStr }
          : c
      )
    );
    const targetCase = demoCases.find((c) => c.id === caseId);
    addDemoTimelineEvent({
      title: `Оновлено стан справи № ${targetCase?.caseNumber ?? ""}`,
      description: newState,
      type: "case",
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const addNoteToCase = (caseId: string, noteText: string) => {
    if (isLiveMode && workspaceId && user) {
      void supabase
        .from("case_notes")
        .insert({
          workspace_id: workspaceId,
          case_id: caseId,
          author_id: user.id,
          content: noteText,
        })
        .then(({ error }) => {
          if (!handleDbError("addNoteToCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const nowStr = `${new Date().toISOString().split("T")[0]} ${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
    const newNote: CaseNote = {
      id: `note-${Date.now()}`,
      text: noteText,
      createdAt: nowStr,
    };
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              notes: [newNote, ...c.notes],
              internalNotes: `${noteText}\n${c.internalNotes}`,
            }
          : c
      )
    );
    const targetCase = demoCases.find((c) => c.id === caseId);
    addDemoTimelineEvent({
      title: `Додано нову особисту нотатку по справі № ${targetCase?.caseNumber ?? ""}`,
      description: noteText,
      type: "task",
      lawyerOnly: true,
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const updateInternalNotes = (caseId: string, newNotes: string) => {
    if (isLiveMode) {
      if (newNotes.trim()) addNoteToCase(caseId, newNotes.trim());
      return;
    }
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, internalNotes: newNotes } : c
      )
    );
    addDemoTimelineEvent({
      title: "Оновлено внутрішні нотатки адвоката",
      description: "Додано нові відомості або правову позицію.",
      type: "task",
      lawyerOnly: true,
      caseId,
    });
  };

  const updateNoteInCase = (
    caseId: string,
    noteId: string,
    newText: string
  ) => {
    if (isLiveMode) {
      void supabase
        .from("case_notes")
        .update({ content: newText })
        .eq("id", noteId)
        .then(({ error }) => {
          if (!handleDbError("updateNoteInCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              notes: c.notes.map((n) =>
                n.id === noteId ? { ...n, text: newText } : n
              ),
            }
          : c
      )
    );
  };

  const addCase: AppDataContextType["addCase"] = (newCaseData) => {
    if (isLiveMode && workspaceId) {
      const matchedClient =
        (newCaseData.clientId
          ? clients.find((c) => c.id === newCaseData.clientId)
          : undefined) ??
        clients.find(
          (c) =>
            (newCaseData.clientEmail &&
              c.email.toLowerCase() === newCaseData.clientEmail.toLowerCase()) ||
            c.name.toLowerCase() === newCaseData.clientName.toLowerCase()
        ) ??
        clients[0];

      if (!matchedClient) {
        toast.info("Немає клієнта", "Спочатку запросіть клієнта у розділі «Клієнти», щоб прив'язати до нього справу.");
        return;
      }

      void supabase
        .from("cases")
        .insert({
          workspace_id: workspaceId,
          client_id: matchedClient.id,
          case_number: newCaseData.caseNumber,
          title: newCaseData.title,
          case_type: CASE_TYPE_TO_DB[newCaseData.caseType],
          status: CASE_STATUS_TO_DB[newCaseData.status ?? "В провадженні"],
          public_case_state:
            "Справу зареєстровано в системі, розпочато підготовку процесуальних документів.",
        })
        .then(({ error }) => {
          if (!handleDbError("addCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const nowStr = `${new Date().toISOString().split("T")[0]} ${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
    const newCaseId = `case-${Date.now()}`;
    const newCase: CaseItem = {
      id: newCaseId,
      caseNumber: newCaseData.caseNumber,
      title: newCaseData.title,
      caseType: newCaseData.caseType,
      clientId: newCaseData.clientId ?? "client-kovalenko",
      clientName: newCaseData.clientName,
      clientPhone: newCaseData.clientPhone ?? "+380671112233",
      clientEmail: newCaseData.clientEmail ?? "client@example.com",
      googleDriveFolderUrl: "",
      currentPublicState:
        "Справу зареєстровано в системі, розпочато підготовку процесуальних документів.",
      stateUpdatedAt: nowStr,
      internalNotes: "",
      notes: [],
      hearings: [],
      tasks: [],
      linkedServices: ["Комплексне представництво"],
      documents: [],
      invoicesCount: 0,
      status: newCaseData.status ?? "В провадженні",
    };
    setDemoCases((prev) => [newCase, ...prev]);
    addDemoTimelineEvent({
      title: `Створено нову справу № ${newCase.caseNumber}`,
      description: `${newCase.title} (Клієнт: ${newCase.clientName}).`,
      type: "case",
      caseId: newCaseId,
      clientId: newCase.clientId,
    });
  };

  const updateCase = (caseId: string, updated: Partial<CaseItem>) => {
    if (isLiveMode) {
      const payload: DbTables["cases"]["Update"] = {};
      if (updated.caseNumber !== undefined)
        payload.case_number = updated.caseNumber;
      if (updated.title !== undefined) payload.title = updated.title;
      if (updated.caseType !== undefined)
        payload.case_type = CASE_TYPE_TO_DB[updated.caseType];
      if (updated.status !== undefined)
        payload.status = CASE_STATUS_TO_DB[updated.status];
      if (updated.currentPublicState !== undefined)
        payload.public_case_state = updated.currentPublicState;
      if (updated.googleDriveFolderUrl !== undefined)
        payload.google_drive_folder_url = updated.googleDriveFolderUrl || null;

      void supabase
        .from("cases")
        .update(payload)
        .eq("id", caseId)
        .then(({ error }) => {
          if (!handleDbError("updateCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, ...updated } : c))
    );
    addDemoTimelineEvent({
      title: "Оновлено дані справи",
      description: "Внесено зміни в інформацію про справу.",
      type: "case",
      caseId,
    });
  };

  const addHearingToCase = (
    caseId: string,
    hearing: Omit<HearingItem, "id">
  ) => {
    if (isLiveMode && workspaceId) {
      const { starts_at, ends_at } = buildHearingTimestamps(
        hearing.date,
        hearing.time
      );
      void supabase
        .from("hearings")
        .insert({
          workspace_id: workspaceId,
          case_id: caseId,
          hearing_type: hearing.hearingType ?? null,
          starts_at,
          ends_at,
          court_name: hearing.court,
          court_address: hearing.address ?? null,
          courtroom: hearing.room || null,
          judge: hearing.judge ?? null,
          format: HEARING_FORMAT_TO_DB[hearing.format],
          video_conference_url: hearing.videoConferenceUrl || null,
          status: HEARING_STATUS_TO_DB[hearing.status],
        })
        .then(({ error }) => {
          if (!handleDbError("addHearingToCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const newHearing: HearingItem = { id: `h-${Date.now()}`, ...hearing };
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, hearings: [newHearing, ...c.hearings] } : c
      )
    );
    addDemoTimelineEvent({
      title: "Додано нове засідання",
      description: `${newHearing.hearingType || "Судове засідання"}: ${newHearing.date} о ${newHearing.time} (${newHearing.court}).`,
      type: "hearing",
      caseId,
    });
  };

  const updateHearingInCase = (
    caseId: string,
    hearingId: string,
    updated: Partial<HearingItem>
  ) => {
    if (isLiveMode) {
      const payload: DbTables["hearings"]["Update"] = {};
      if (updated.hearingType !== undefined)
        payload.hearing_type = updated.hearingType || null;
      if (updated.court !== undefined) payload.court_name = updated.court;
      if (updated.address !== undefined)
        payload.court_address = updated.address || null;
      if (updated.room !== undefined) payload.courtroom = updated.room || null;
      if (updated.judge !== undefined) payload.judge = updated.judge || null;
      if (updated.format !== undefined)
        payload.format = HEARING_FORMAT_TO_DB[updated.format];
      if (updated.status !== undefined)
        payload.status = HEARING_STATUS_TO_DB[updated.status];
      if (updated.videoConferenceUrl !== undefined)
        payload.video_conference_url = updated.videoConferenceUrl || null;
      if (updated.date !== undefined || updated.time !== undefined) {
        const existing = cases
          .find((c) => c.id === caseId)
          ?.hearings.find((h) => h.id === hearingId);
        const { starts_at, ends_at } = buildHearingTimestamps(
          updated.date ?? existing?.date ?? new Date().toISOString().slice(0, 10),
          updated.time ?? existing?.time ?? "10:00"
        );
        payload.starts_at = starts_at;
        payload.ends_at = ends_at;
      }

      void supabase
        .from("hearings")
        .update(payload)
        .eq("id", hearingId)
        .then(({ error }) => {
          if (!handleDbError("updateHearingInCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              hearings: c.hearings.map((h) =>
                h.id === hearingId ? { ...h, ...updated } : h
              ),
            }
          : c
      )
    );
  };

  const proposeTask = (
    caseId: string,
    taskTitle: string,
    dueDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
  ) => {
    if (isLiveMode && workspaceId && user) {
      const targetCase = cases.find((c) => c.id === caseId);
      const clientId =
        role === "client" ? user.id : (targetCase?.clientId ?? user.id);

      const isClient = role === "client";
      void supabase
        .from("tasks")
        .insert({
          workspace_id: workspaceId,
          case_id: caseId || null,
          client_id: clientId,
          title: taskTitle,
          due_date: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
          visibility: "client",
          proposed_by_client: isClient,
          status: isClient ? "pending_approval" : "in_progress",
        })
        .then(({ error }) => {
          if (!handleDbError("proposeTask", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const newTask: TaskItem = {
      id: `t-${Date.now()}`,
      title: taskTitle,
      dueDate,
      status: "Очікує погодження",
      isInternal: false,
      proposedByClient: true,
    };
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, tasks: [newTask, ...c.tasks] } : c
      )
    );
    const targetCase = demoCases.find((c) => c.id === caseId);
    addDemoTimelineEvent({
      title: `Клієнт запропонував задачу у справі № ${targetCase?.caseNumber ?? ""}`,
      description: taskTitle,
      type: "task",
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const approveTask = (caseId: string, taskId: string) => {
    if (isLiveMode) {
      void supabase
        .from("tasks")
        .update({ status: "in_progress" })
        .eq("id", taskId)
        .then(({ error }) => {
          if (!handleDbError("approveTask", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              tasks: c.tasks.map((t) =>
                t.id === taskId ? { ...t, status: "В процесі" as const } : t
              ),
            }
          : c
      )
    );
    const targetCase = demoCases.find((c) => c.id === caseId);
    const targetTask = targetCase?.tasks.find((t) => t.id === taskId);
    addDemoTimelineEvent({
      title: `Адвокат погодив задачу: ${targetTask?.title ?? ""}`,
      description: "Задачу переведено в статус «В процесі».",
      type: "task",
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const updateTaskInCase = (
    caseId: string,
    taskId: string,
    updated: Partial<TaskItem>
  ) => {
    if (isLiveMode) {
      const payload: DbTables["tasks"]["Update"] = {};
      if (updated.title !== undefined) payload.title = updated.title;
      if (updated.dueDate !== undefined) {
        payload.due_date = updated.dueDate
          ? new Date(`${updated.dueDate}T12:00:00`).toISOString()
          : null;
      }
      if (updated.status !== undefined)
        payload.status = TASK_STATUS_TO_DB[updated.status];
      if (updated.isInternal !== undefined)
        payload.visibility = updated.isInternal ? "internal" : "client";

      void supabase
        .from("tasks")
        .update(payload)
        .eq("id", taskId)
        .then(({ error }) => {
          if (!handleDbError("updateTaskInCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              tasks: c.tasks.map((t) =>
                t.id === taskId ? { ...t, ...updated } : t
              ),
            }
          : c
      )
    );
  };

  const createInvoice: AppDataContextType["createInvoice"] = (data) => {
    if (isLiveMode && workspaceId) {
      const targetCase = cases.find((c) => c.id === data.caseId);
      const clientId = targetCase?.clientId ?? clients[0]?.id;
      if (!clientId) {
        toast.error("Помилка", "Не знайдено клієнта для виставлення рахунку.");
        return;
      }
      const nextNumber =
        data.number ??
        `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(4, "0")}`;

      void supabase
        .from("invoices")
        .insert({
          workspace_id: workspaceId,
          client_id: clientId,
          case_id: targetCase?.id ?? null,
          invoice_number: nextNumber,
          service_title: data.serviceTitle,
          amount: data.amount,
          due_date: data.dueDate ?? null,
          iban_details: data.iban ?? null,
          status: INVOICE_STATUS_TO_DB[data.status ?? "Виставлено"],
        })
        .then(({ error }) => {
          if (!handleDbError("createInvoice", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const targetCase = demoCases.find((c) => c.id === data.caseId);
    const nextNumber =
      data.number ??
      `INV-2026-${String(demoInvoices.length + 45).padStart(4, "0")}`;

    const newInvoice: InvoiceItem = {
      id: `inv-${Date.now()}`,
      number: nextNumber,
      caseId: data.caseId,
      caseTitle: targetCase?.title
        ? `Справа № ${targetCase.caseNumber}`
        : "Юридична справа",
      clientId: targetCase?.clientId ?? "client-kovalenko",
      clientName: data.clientName,
      amount: data.amount,
      date: dateStr,
      dueDate: data.dueDate ?? "2026-11-20",
      status: data.status ?? "Виставлено",
      serviceTitle: data.serviceTitle,
      paymentLink: "https://pay.example.com/inv-new",
      iban: data.iban ?? "UA683052990000026001234567890",
    };
    setDemoInvoices((prev) => [newInvoice, ...prev]);
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === data.caseId ? { ...c, invoicesCount: c.invoicesCount + 1 } : c
      )
    );
    addDemoTimelineEvent({
      title: `Виставлено рахунок № ${newInvoice.number}`,
      description: `${newInvoice.serviceTitle} — ${newInvoice.amount.toLocaleString()} грн (Клієнт: ${newInvoice.clientName}).`,
      type: "invoice",
      caseId: data.caseId,
      clientId: targetCase?.clientId,
    });
  };

  const updateInvoice = (invoiceId: string, updated: Partial<InvoiceItem>) => {
    if (isLiveMode) {
      const payload: DbTables["invoices"]["Update"] = {};
      if (updated.number !== undefined) payload.invoice_number = updated.number;
      if (updated.serviceTitle !== undefined)
        payload.service_title = updated.serviceTitle;
      if (updated.amount !== undefined) payload.amount = updated.amount;
      if (updated.dueDate !== undefined)
        payload.due_date = updated.dueDate || null;
      if (updated.iban !== undefined)
        payload.iban_details = updated.iban || null;
      if (updated.paymentLink !== undefined)
        payload.payment_link = updated.paymentLink || null;
      if (updated.status !== undefined) {
        payload.status = INVOICE_STATUS_TO_DB[updated.status];
        if (updated.status === "Сплачено") {
          payload.paid_at = new Date().toISOString();
        }
      }

      void supabase
        .from("invoices")
        .update(payload)
        .eq("id", invoiceId)
        .then(({ error }) => {
          if (!handleDbError("updateInvoice", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoInvoices((prev) =>
      prev.map((inv) => (inv.id === invoiceId ? { ...inv, ...updated } : inv))
    );
  };

  const markInvoicePaid = (invoiceId: string) => {
    if (isLiveMode) {
      void supabase
        .from("invoices")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("id", invoiceId)
        .then(({ error }) => {
          if (!handleDbError("markInvoicePaid", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: "Сплачено" as const } : inv
      )
    );
    const targetInvoice = demoInvoices.find((inv) => inv.id === invoiceId);
    addDemoTimelineEvent({
      title: `Підтверджено оплату рахунку ${targetInvoice?.number ?? ""}`,
      description: `Сума: ${targetInvoice?.amount.toLocaleString()} грн (${targetInvoice?.clientName ?? ""}).`,
      type: "invoice",
      caseId: targetInvoice?.caseId,
      clientId: targetInvoice?.clientId,
    });
  };

  const cancelInvoice = (invoiceId: string) => {
    if (isLiveMode) {
      void supabase
        .from("invoices")
        .update({ status: "cancelled" })
        .eq("id", invoiceId)
        .then(({ error }) => {
          if (!handleDbError("cancelInvoice", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: "Скасовано" as const } : inv
      )
    );
    const targetInvoice = demoInvoices.find((inv) => inv.id === invoiceId);
    addDemoTimelineEvent({
      title: `Скасовано рахунок ${targetInvoice?.number ?? ""}`,
      description: "Рахунок переведено у статус «Скасовано».",
      type: "invoice",
      caseId: targetInvoice?.caseId,
      clientId: targetInvoice?.clientId,
    });
  };

  const sendMessage = (
    clientId: string,
    text: string,
    senderRole: "lawyer" | "client"
  ) => {
    if (isLiveMode && workspaceId && user) {
      const targetClientId = role === "client" ? user.id : clientId;
      void supabase
        .from("messages")
        .insert({
          workspace_id: workspaceId,
          client_id: targetClientId,
          sender_id: user.id,
          body: text,
        })
        .then(({ error }) => {
          if (!handleDbError("sendMessage", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const newMsg = {
      id: `m-${Date.now()}`,
      senderRole,
      senderName: senderRole === "lawyer" ? "Адвокат" : "Клієнт",
      text,
      timestamp: timeStr,
      isRead: false,
    };
    setDemoClients((prev) =>
      prev.map((cl) =>
        cl.id === clientId
          ? {
              ...cl,
              lastMessage: text,
              lastMessageTime: timeStr,
              unreadCount:
                senderRole === "lawyer" ? cl.unreadCount : cl.unreadCount + 1,
              messages: [...cl.messages, newMsg],
            }
          : cl
      )
    );
    addDemoTimelineEvent({
      title:
        senderRole === "lawyer"
          ? "Адвокат надіслав повідомлення"
          : "Клієнт надіслав повідомлення",
      description: text,
      type: "message",
      clientId,
    });
  };

  const markDialogRead = (clientId: string) => {
    if (isLiveMode && workspaceId && user) {
      const targetClientId = role === "client" ? user.id : clientId;
      void supabase
        .rpc("mark_dialog_read", {
          p_workspace_id: workspaceId,
          p_client_id: targetClientId,
        })
        .then(({ error }) => {
          if (!error) invalidateWorkspace();
        });
      return;
    }

    setDemoClients((prev) =>
      prev.map((cl) => (cl.id === clientId ? { ...cl, unreadCount: 0 } : cl))
    );
  };

  const addClient: AppDataContextType["addClient"] = async (newClient) => {
    if (isLiveMode && workspaceId) {
      const { data, error } = await supabase.functions.invoke("invite-client", {
        body: {
          workspace_id: workspaceId,
          client_name: newClient.name,
          client_email: newClient.email,
          client_phone: newClient.phone || undefined,
        },
      });
      if (error) {
        return { error: error.message };
      }
      if (data?.error) {
        return { error: String(data.error) };
      }
      invalidateWorkspace();
      return {
        inviteCode: data?.invite?.invite_code as string | undefined,
        deepLink: data?.deep_link as string | undefined,
        otpSent: Boolean(data?.otp_sent),
        otpError: (data?.otp_error as string | null | undefined) ?? null,
      };
    }

    const client: ClientContact = {
      id: `client-${Date.now()}`,
      name: newClient.name,
      phone: newClient.phone,
      email: newClient.email,
      activeCaseNumber: newClient.activeCaseNumber ?? "",
      unreadCount: 0,
      lastMessage: "",
      lastMessageTime: "",
      messages: [],
    };
    setDemoClients((prev) => [client, ...prev]);
    addDemoTimelineEvent({
      title: "Додано нового клієнта",
      description: `Зареєстровано клієнта: ${client.name}.`,
      type: "system",
      lawyerOnly: true,
      clientId: client.id,
    });
    return {};
  };

  const manageClientAccess = async (
    clientId: string,
    action: "block" | "restore"
  ) => {
    if (!isLiveMode || !workspaceId) {
      return {};
    }
    const { data, error } = await supabase.functions.invoke(
      "manage-client-access",
      {
        body: {
          workspace_id: workspaceId,
          client_id: clientId,
          action,
        },
      }
    );
    if (error) return { error: error.message };
    if (data?.error) return { error: String(data.error) };
    invalidateWorkspace();
    return {};
  };

  const addService = (newSrv: Omit<ServiceItem, "id">) => {
    if (isLiveMode && workspaceId) {
      void supabase
        .from("services_catalog")
        .insert({
          workspace_id: workspaceId,
          title: newSrv.title,
          description: newSrv.description,
          category: SERVICE_CATEGORY_TO_DB[newSrv.category],
          subcategory: newSrv.subcategory ?? null,
          price: newSrv.price,
          price_note: newSrv.priceNote ?? null,
        })
        .then(({ error }) => {
          if (!handleDbError("addService", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const item: ServiceItem = { id: `srv-${Date.now()}`, ...newSrv };
    setDemoServices((prev) => [item, ...prev]);
    addDemoTimelineEvent({
      title: "Оновлено каталог послуг",
      description: `Додано нову послугу: «${item.title}» (${item.price.toLocaleString()} грн).`,
      type: "system",
      lawyerOnly: true,
    });
  };

  const updateService = (id: string, updated: Partial<ServiceItem>) => {
    if (isLiveMode) {
      const payload: DbTables["services_catalog"]["Update"] = {};
      if (updated.title !== undefined) payload.title = updated.title;
      if (updated.description !== undefined)
        payload.description = updated.description;
      if (updated.category !== undefined)
        payload.category = SERVICE_CATEGORY_TO_DB[updated.category];
      if (updated.subcategory !== undefined)
        payload.subcategory = updated.subcategory || null;
      if (updated.price !== undefined) payload.price = updated.price;
      if (updated.priceNote !== undefined)
        payload.price_note = updated.priceNote || null;

      void supabase
        .from("services_catalog")
        .update(payload)
        .eq("id", id)
        .then(({ error }) => {
          if (!handleDbError("updateService", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updated } : s))
    );
  };

  // Soft Delete helpers (is_active = false, deleted_at = now())
  const deleteCase = (caseId: string) => {
    if (isLiveMode) {
      void supabase
        .from("cases")
        .update({ is_active: false, deleted_at: new Date().toISOString() })
        .eq("id", caseId)
        .then(({ error }) => {
          if (!handleDbError("deleteCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }
    setDemoCases((prev) => prev.filter((c) => c.id !== caseId));
  };

  const deleteNoteInCase = (caseId: string, noteId: string) => {
    if (isLiveMode) {
      void supabase
        .from("case_notes")
        .update({ is_active: false, deleted_at: new Date().toISOString() })
        .eq("id", noteId)
        .then(({ error }) => {
          if (!handleDbError("deleteNoteInCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, notes: c.notes.filter((n) => n.id !== noteId) }
          : c
      )
    );
  };

  const deleteHearingInCase = (caseId: string, hearingId: string) => {
    if (isLiveMode) {
      void supabase
        .from("hearings")
        .update({ is_active: false, deleted_at: new Date().toISOString() })
        .eq("id", hearingId)
        .then(({ error }) => {
          if (!handleDbError("deleteHearingInCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, hearings: c.hearings.filter((h) => h.id !== hearingId) }
          : c
      )
    );
  };

  const deleteTaskInCase = (caseId: string, taskId: string) => {
    if (isLiveMode) {
      void supabase
        .from("tasks")
        .update({ is_active: false, deleted_at: new Date().toISOString() })
        .eq("id", taskId)
        .then(({ error }) => {
          if (!handleDbError("deleteTaskInCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, tasks: c.tasks.filter((t) => t.id !== taskId) }
          : c
      )
    );
  };

  const deleteInvoice = (invoiceId: string) => {
    if (isLiveMode) {
      void supabase
        .from("invoices")
        .update({ is_active: false, deleted_at: new Date().toISOString() })
        .eq("id", invoiceId)
        .then(({ error }) => {
          if (!handleDbError("deleteInvoice", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }
    setDemoInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
  };

  const deleteService = (serviceId: string) => {
    if (isLiveMode) {
      void supabase
        .from("services_catalog")
        .update({ is_active: false })
        .eq("id", serviceId)
        .then(({ error }) => {
          if (!handleDbError("deleteService", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }
    setDemoServices((prev) => prev.filter((s) => s.id !== serviceId));
  };

  return (
    <AppDataContext.Provider
      value={{
        cases,
        timeline,
        invoices,
        services,
        clients,
        isLoadingData,
        refreshAll,
        updateCasePublicState,
        updateInternalNotes,
        addNoteToCase,
        updateNoteInCase,
        addCase,
        updateCase,
        addHearingToCase,
        updateHearingInCase,
        proposeTask,
        approveTask,
        updateTaskInCase,
        createInvoice,
        updateInvoice,
        markInvoicePaid,
        cancelInvoice,
        sendMessage,
        markDialogRead,
        addClient,
        manageClientAccess,
        addService,
        updateService,
        deleteCase,
        deleteNoteInCase,
        deleteHearingInCase,
        deleteTaskInCase,
        deleteInvoice,
        deleteService,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used within an AppDataProvider");
  }
  return context;
}
