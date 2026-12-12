import { toast } from "@/context/toast-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { useRole } from "@/context/role-context";
import {
  CaseClientSummary,
  CaseItem,
  CaseNote,
  CaseStateHistoryEntry,
  CaseStatus,
  ClientContact,
  DEFAULT_SERVICE_CATEGORIES,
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
  TaskStatus,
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
  mapCaseStateHistoryRow,
  mapDocumentRow,
  mapHearingRow,
  mapInvoiceRow,
  mapMessageRow,
  mapNoteRow,
  mapServiceCategoryToDb,
  mapServiceRow,
  mapTaskRow,
  mapTimelineRow,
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

const TIMELINE_PAGE_SIZE = 20;

interface WorkspaceSnapshot {
  cases: CaseItem[];
  archivedCasesCount: number;
  standaloneTasks: TaskItem[];
  timeline: TimelineEvent[];
  hasMoreTimeline: boolean;
  invoices: InvoiceItem[];
  services: ServiceItem[];
  clients: ClientContact[];
  blockedClients: ClientContact[];
}

interface AppDataContextType {
  cases: CaseItem[];
  archivedCases: CaseItem[];
  archivedCasesCount: number;
  standaloneTasks: TaskItem[];
  isLoadingArchive: boolean;
  loadArchivedCases: () => Promise<void>;
  timeline: TimelineEvent[];
  hasMoreTimeline: boolean;
  isLoadingMoreTimeline: boolean;
  loadMoreTimeline: () => Promise<void>;
  invoices: InvoiceItem[];
  services: ServiceItem[];
  serviceCategories: string[];
  clients: ClientContact[];
  blockedClients: ClientContact[];
  isLoadingData: boolean;
  refreshAll: () => Promise<void>;
  updateCasePublicState: (caseId: string, newState: string) => void;
  updateCaseStateHistoryEntry: (
    caseId: string,
    entryId: string,
    newText: string
  ) => void;
  updateInternalNotes: (caseId: string, newNotes: string) => void;
  addNoteToCase: (caseId: string, noteText: string) => void;
  updateNoteInCase: (caseId: string, noteId: string, newText: string) => void;
  addCase: (newCase: {
    caseNumber: string;
    title: string;
    caseType: "Цивільна" | "Господарська" | "Кримінальна" | "Адміністративна";
    clientId?: string;
    clientIds?: string[];
    clients?: CaseClientSummary[];
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    status?: CaseStatus;
  }) => Promise<boolean>;
  updateCase: (caseId: string, updated: Partial<CaseItem>) => Promise<boolean>;
  addHearingToCase: (caseId: string, hearing: Omit<HearingItem, "id">) => void;
  updateHearingInCase: (
    caseId: string,
    hearingId: string,
    updated: Partial<HearingItem>
  ) => void;
  addDocumentToCase: (
    caseId: string,
    doc: { title: string; type: "Файл" | "Папка"; driveUrl: string }
  ) => void;
  updateDocumentInCase: (
    caseId: string,
    docId: string,
    updated: { title?: string; type?: "Файл" | "Папка"; driveUrl?: string }
  ) => void;
  deleteDocumentInCase: (caseId: string, docId: string) => void;
  proposeTask: (
    caseId: string,
    taskTitle: string,
    dueDate?: string,
    status?: TaskStatus
  ) => void;
  updateTaskInCase: (
    caseId: string,
    taskId: string,
    updated: Partial<TaskItem> & { caseId?: string }
  ) => void;
  createInvoice: (invoiceData: {
    caseId: string;
    clientId?: string;
    clientName: string;
    amount: number;
    serviceTitle: string;
    dueDate?: string;
    number?: string;
    status?: InvoiceStatus;
    iban?: string;
    paymentLink?: string;
  }) => void;
  updateInvoice: (invoiceId: string, updated: Partial<InvoiceItem>) => void;
  markInvoicePaid: (invoiceId: string) => void;
  cancelInvoice: (invoiceId: string) => void;
  sendMessage: (
    clientId: string,
    text: string,
    senderRole: "lawyer" | "client"
  ) => void;
  editMessage: (
    clientId: string,
    messageId: string,
    text: string
  ) => Promise<{ error?: string }>;
  markDialogRead: (clientId: string) => void;
  addClient: (client: {
    name: string;
    phone: string;
    email: string;
    privateLabel?: string;
    activeCaseNumber?: string;
  }) => Promise<InviteClientResult>;
  updateClientPrivateLabel: (
    clientId: string,
    privateLabel: string
  ) => Promise<{ error?: string }>;
  manageClientAccess: (
    clientId: string,
    action: "block" | "restore"
  ) => Promise<{ error?: string }>;
  addServiceCategory: (category: string) => void;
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
  archivedCasesCount: 0,
  standaloneTasks: [],
  timeline: [],
  hasMoreTimeline: false,
  invoices: [],
  services: [],
  clients: [],
  blockedClients: [],
};

function parseCaseStateUpdatedMs(caseItem: CaseItem): number {
  const raw = caseItem.stateUpdatedAtIso ?? caseItem.stateUpdatedAt;
  if (!raw) return 0;
  const localMatch =
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(
      raw.trim()
    );
  if (localMatch) {
    const [, y, m, d, hh, mm, ss] = localMatch;
    return new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      ss ? Number(ss) : 0
    ).getTime();
  }
  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? 0 : ms;
}

function sortCasesByStateUpdatedDesc(items: CaseItem[]): CaseItem[] {
  return [...items].sort(
    (a, b) => parseCaseStateUpdatedMs(b) - parseCaseStateUpdatedMs(a)
  );
}

function buildCaseClients(
  primaryClientId: string,
  extraClientIds: string[],
  profileMap: Map<string, DbTables["profiles"]["Row"]>,
  privateLabelByClient?: Map<string, string>
): {
  clientId: string;
  clientIds: string[];
  clients: CaseClientSummary[];
  clientName: string;
  clientPhone: string;
  clientEmail: string;
} {
  const uniqueIds = Array.from(
    new Set([primaryClientId, ...extraClientIds].filter(Boolean))
  );
  const clients: CaseClientSummary[] = uniqueIds.map((id) => {
    const p = profileMap.get(id);
    return {
      id,
      name: p?.full_name ?? "Клієнт",
      phone: p?.phone ?? "",
      email: p?.email ?? "",
      avatarColorIndex: p?.avatar_color_index ?? undefined,
      privateLabel: privateLabelByClient?.get(id),
    };
  });
  const primary = clients[0];
  return {
    clientId: primary?.id ?? primaryClientId,
    clientIds: uniqueIds,
    clients,
    clientName: clients.map((c) => c.name).join(", ") || "Клієнт",
    clientPhone: primary?.phone ?? "",
    clientEmail: primary?.email ?? "",
  };
}

async function fetchWorkspaceSnapshot(
  workspaceId: string,
  userId: string,
  role: "lawyer" | "client"
): Promise<WorkspaceSnapshot> {
  const [
    membersRes,
    profilesRes,
    privateLabelsRes,
    casesRes,
    closedCasesRes,
    caseClientsRes,
    stateHistoryRes,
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
      .eq("workspace_id", workspaceId),
    supabase.from("profiles").select("*"),
    role === "lawyer"
      ? supabase
          .from("client_private_labels")
          .select("*")
          .eq("workspace_id", workspaceId)
      : Promise.resolve({
          data: [] as DbTables["client_private_labels"]["Row"][],
          error: null,
        }),
    supabase
      .from("cases")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .eq("status", "open")
      .order("public_state_updated_at", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("cases")
      .select("id, client_id")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .eq("status", "closed"),
    supabase
      .from("case_clients")
      .select("*")
      .eq("workspace_id", workspaceId),
    supabase
      .from("case_state_history")
      .select("*")
      .eq("workspace_id", workspaceId)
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
      .limit(TIMELINE_PAGE_SIZE + 1),
  ]);

  const members = membersRes.data ?? [];
  const profiles = profilesRes.data ?? [];
  const privateLabelRows = privateLabelsRes.data ?? [];
  const caseRows = casesRes.data ?? [];
  const caseClientRows = caseClientsRes.data ?? [];
  const stateHistoryRows = stateHistoryRes.data ?? [];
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
  const privateLabelByClient = new Map<string, string>(
    privateLabelRows
      .filter((row) => row.private_label.trim().length > 0)
      .map((row) => [row.client_id, row.private_label.trim()])
  );
  const caseMap = new Map<string, DbTables["cases"]["Row"]>(
    caseRows.map((c) => [c.id, c])
  );
  const lawyerIds = new Set(
    members.filter((m) => m.role === "lawyer").map((m) => m.user_id)
  );

  // Group child entities by case_id
  const stateHistoryByCase = new Map<string, CaseStateHistoryEntry[]>();
  for (const h of stateHistoryRows) {
    const arr = stateHistoryByCase.get(h.case_id) ?? [];
    arr.push(mapCaseStateHistoryRow(h));
    stateHistoryByCase.set(h.case_id, arr);
  }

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
  const standaloneTasks: TaskItem[] = [];
  for (const t of taskRows) {
    const mapped = mapTaskRow(t);
    if (!t.case_id) {
      standaloneTasks.push(mapped);
      continue;
    }
    const arr = tasksByCase.get(t.case_id) ?? [];
    arr.push(mapped);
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

  const caseClientIdsByCase = new Map<string, string[]>();
  for (const cc of caseClientRows) {
    const arr = caseClientIdsByCase.get(cc.case_id) ?? [];
    arr.push(cc.client_id);
    caseClientIdsByCase.set(cc.case_id, arr);
  }

  const closedCaseRows = closedCasesRes.data ?? [];
  const closedCasesCountByClient = new Map<string, number>();
  for (const closedCase of closedCaseRows) {
    const clientIds = new Set<string>([
      closedCase.client_id,
      ...(caseClientIdsByCase.get(closedCase.id) ?? []),
    ]);
    for (const cid of clientIds) {
      if (!cid) continue;
      closedCasesCountByClient.set(
        cid,
        (closedCasesCountByClient.get(cid) ?? 0) + 1
      );
    }
  }

  const archivedCasesCount =
    role === "client"
      ? closedCaseRows.filter(
          (c) =>
            c.client_id === userId ||
            (caseClientIdsByCase.get(c.id)?.includes(userId) ?? false)
        ).length
      : closedCaseRows.length;

  const mappedCases: CaseItem[] = caseRows.map((c) => {
    const notes = notesByCase.get(c.id) ?? [];
    const clientInfo = buildCaseClients(
      c.client_id,
      caseClientIdsByCase.get(c.id) ?? [],
      profileMap,
      privateLabelByClient
    );
    return {
      id: c.id,
      caseNumber: c.case_number,
      title: c.title,
      caseType: CASE_TYPE_TO_UI[c.case_type],
      ...clientInfo,
      googleDriveFolderUrl: c.google_drive_folder_url ?? "",
      currentPublicState: c.public_case_state,
      stateUpdatedAt: formatIsoDateTime(c.public_state_updated_at),
      stateUpdatedAtIso: c.public_state_updated_at,
      stateHistory: stateHistoryByCase.get(c.id) ?? [],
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

  // Build ClientContact lists (active and access-restricted clients)
  const mapClientMember = (
    m: DbTables["workspace_members"]["Row"]
  ): ClientContact => {
    const profile = profileMap.get(m.user_id);
    const clientCase = caseRows.find(
      (c) =>
        c.client_id === m.user_id ||
        (caseClientIdsByCase.get(c.id)?.includes(m.user_id) ?? false)
    );
    const msgBucket = messagesByClient.get(m.user_id);
    const msgs = msgBucket?.list ?? [];
    const lastMsg = msgs[msgs.length - 1];

    return {
      id: m.user_id,
      name: profile?.full_name ?? "Клієнт",
      phone: profile?.phone ?? "",
      email: profile?.email ?? "",
      avatarColorIndex: profile?.avatar_color_index ?? undefined,
      privateLabel: privateLabelByClient.get(m.user_id),
      isAccessRestricted: !m.is_active,
      activeCaseNumber: clientCase?.case_number ?? "",
      closedCasesCount: closedCasesCountByClient.get(m.user_id) ?? 0,
      unreadCount: msgBucket?.unreadForMe ?? 0,
      lastMessage: lastMsg?.text ?? "",
      lastMessageTime: lastMsg?.timestamp ?? "",
      messages: msgs,
    };
  };

  const clientMembers = members.filter((m) => m.role === "client");
  const mappedClients: ClientContact[] = clientMembers
    .filter((m) => m.is_active)
    .map(mapClientMember);
  const mappedBlockedClients: ClientContact[] = clientMembers
    .filter((m) => !m.is_active)
    .map(mapClientMember);

  const hasMoreTimeline = timelineRows.length > TIMELINE_PAGE_SIZE;
  const visibleTimelineRows = hasMoreTimeline
    ? timelineRows.slice(0, TIMELINE_PAGE_SIZE)
    : timelineRows;

  return {
    cases: mappedCases,
    archivedCasesCount,
    standaloneTasks,
    timeline: visibleTimelineRows.map(mapTimelineRow),
    hasMoreTimeline,
    invoices: invoiceRows.map((inv) =>
      mapInvoiceRow(inv, caseMap, profileMap)
    ),
    services: serviceRows.map(mapServiceRow),
    clients: mappedClients,
    blockedClients: mappedBlockedClients,
  };
}

async function fetchArchivedCases(
  workspaceId: string,
  role: "lawyer" | "client"
): Promise<CaseItem[]> {
  const { data: caseRows, error } = await supabase
    .from("cases")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .eq("status", "closed")
    .order("public_state_updated_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  const closedCases = caseRows ?? [];
  if (closedCases.length === 0) {
    return [];
  }

  const caseIds = closedCases.map((c) => c.id);

  const [
    profilesRes,
    privateLabelsRes,
    caseClientsRes,
    stateHistoryRes,
    notesRes,
    docsRes,
    hearingsRes,
    tasksRes,
    invoicesRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*"),
    role === "lawyer"
      ? supabase
          .from("client_private_labels")
          .select("*")
          .eq("workspace_id", workspaceId)
      : Promise.resolve({
          data: [] as DbTables["client_private_labels"]["Row"][],
          error: null,
        }),
    supabase
      .from("case_clients")
      .select("*")
      .eq("workspace_id", workspaceId)
      .in("case_id", caseIds),
    supabase
      .from("case_state_history")
      .select("*")
      .eq("workspace_id", workspaceId)
      .in("case_id", caseIds)
      .order("created_at", { ascending: false }),
      role === "lawyer"
        ? supabase
            .from("case_notes")
            .select("*")
            .eq("workspace_id", workspaceId)
            .eq("is_active", true)
            .in("case_id", caseIds)
            .order("created_at", { ascending: false })
        : Promise.resolve({
            data: [] as DbTables["case_notes"]["Row"][],
            error: null,
          }),
      supabase
        .from("case_documents")
        .select("*")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .in("case_id", caseIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("hearings")
        .select("*")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .in("case_id", caseIds)
        .order("starts_at", { ascending: true }),
      supabase
        .from("tasks")
        .select("*")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .in("case_id", caseIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("invoices")
        .select("case_id")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .in("case_id", caseIds),
    ]);

  const profileMap = new Map<string, DbTables["profiles"]["Row"]>(
    (profilesRes.data ?? []).map((p) => [p.id, p])
  );
  const privateLabelByClient = new Map<string, string>(
    (privateLabelsRes.data ?? [])
      .filter((row) => row.private_label.trim().length > 0)
      .map((row) => [row.client_id, row.private_label.trim()])
  );

  const notesByCase = new Map<string, CaseNote[]>();
  for (const n of notesRes.data ?? []) {
    const arr = notesByCase.get(n.case_id) ?? [];
    arr.push(mapNoteRow(n));
    notesByCase.set(n.case_id, arr);
  }

  const docsByCase = new Map<string, ReturnType<typeof mapDocumentRow>[]>();
  for (const d of docsRes.data ?? []) {
    const arr = docsByCase.get(d.case_id) ?? [];
    arr.push(mapDocumentRow(d));
    docsByCase.set(d.case_id, arr);
  }

  const hearingsByCase = new Map<string, HearingItem[]>();
  for (const h of hearingsRes.data ?? []) {
    const arr = hearingsByCase.get(h.case_id) ?? [];
    arr.push(mapHearingRow(h));
    hearingsByCase.set(h.case_id, arr);
  }

  const tasksByCase = new Map<string, TaskItem[]>();
  for (const t of tasksRes.data ?? []) {
    if (!t.case_id) continue;
    const arr = tasksByCase.get(t.case_id) ?? [];
    arr.push(mapTaskRow(t));
    tasksByCase.set(t.case_id, arr);
  }

  const invoiceCountByCase = new Map<string, number>();
  for (const inv of invoicesRes.data ?? []) {
    if (!inv.case_id) continue;
    invoiceCountByCase.set(
      inv.case_id,
      (invoiceCountByCase.get(inv.case_id) ?? 0) + 1
    );
  }

  const caseClientIdsByCase = new Map<string, string[]>();
  for (const cc of caseClientsRes.data ?? []) {
    const arr = caseClientIdsByCase.get(cc.case_id) ?? [];
    arr.push(cc.client_id);
    caseClientIdsByCase.set(cc.case_id, arr);
  }

  const stateHistoryByCase = new Map<string, CaseStateHistoryEntry[]>();
  for (const h of stateHistoryRes.data ?? []) {
    const arr = stateHistoryByCase.get(h.case_id) ?? [];
    arr.push(mapCaseStateHistoryRow(h));
    stateHistoryByCase.set(h.case_id, arr);
  }

  return closedCases.map((c) => {
    const notes = notesByCase.get(c.id) ?? [];
    const clientInfo = buildCaseClients(
      c.client_id,
      caseClientIdsByCase.get(c.id) ?? [],
      profileMap,
      privateLabelByClient
    );
    return {
      id: c.id,
      caseNumber: c.case_number,
      title: c.title,
      caseType: CASE_TYPE_TO_UI[c.case_type],
      ...clientInfo,
      googleDriveFolderUrl: c.google_drive_folder_url ?? "",
      currentPublicState: c.public_case_state,
      stateUpdatedAt: formatIsoDateTime(c.public_state_updated_at),
      stateUpdatedAtIso: c.public_state_updated_at,
      stateHistory: stateHistoryByCase.get(c.id) ?? [],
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
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { role, user, workspaceId, isDemoMode } = useRole();
  const queryClient = useQueryClient();

  const isLiveMode = Boolean(
    !isDemoMode && isSupabaseConfigured && workspaceId && user && role
  );

  // Local mock state (used ONLY in Demo Mode)
  const [demoCases, setDemoCases] = useState<CaseItem[]>(INITIAL_CASES);
  const [demoStandaloneTasks, setDemoStandaloneTasks] = useState<TaskItem[]>([]);
  const [demoTimeline, setDemoTimeline] = useState<TimelineEvent[]>(
    INITIAL_TIMELINE_EVENTS
  );
  const [demoTimelineLimit, setDemoTimelineLimit] = useState<number>(
    TIMELINE_PAGE_SIZE
  );
  const [extraTimelineState, setExtraTimelineState] = useState<{
    scope: string;
    items: TimelineEvent[];
    hasMore: boolean;
  } | null>(null);
  const [isLoadingMoreTimeline, setIsLoadingMoreTimeline] = useState(false);
  const [demoInvoices, setDemoInvoices] =
    useState<InvoiceItem[]>(INITIAL_INVOICES);
  const [demoServices, setDemoServices] =
    useState<ServiceItem[]>(INITIAL_SERVICES);
  const [customServiceCategories, setCustomServiceCategories] = useState<
    string[]
  >([]);
  const [demoClients, setDemoClients] =
    useState<ClientContact[]>(INITIAL_CLIENTS);

  const archiveScopeKey = `${workspaceId ?? ""}:${user?.id ?? ""}:${role ?? ""}`;
  const [enabledArchiveScope, setEnabledArchiveScope] = useState<string | null>(
    null
  );
  const isArchiveEnabled = enabledArchiveScope === archiveScopeKey;

  const queryKey = ["workspace-data", workspaceId, user?.id, role] as const;
  const archivedQueryKey = ["archived-cases", workspaceId, user?.id, role] as const;

  const [isAppActive, setIsAppActive] = useState(
    Platform.OS === "web" ? true : AppState.currentState === "active"
  );
  const prevAppStateRef = useRef(AppState.currentState);

  const { data: liveData, isLoading: isLoadingData } = useQuery({
    queryKey,
    enabled: isLiveMode,
    refetchInterval: isLiveMode && isAppActive ? 15_000 : false,
    queryFn: () =>
      fetchWorkspaceSnapshot(
        workspaceId as string,
        user!.id,
        role as "lawyer" | "client"
      ),
  });

  const {
    data: liveArchivedCases,
    isLoading: isLoadingLiveArchive,
    isFetching: isFetchingLiveArchive,
    refetch: refetchArchivedCases,
  } = useQuery({
    queryKey: archivedQueryKey,
    enabled: isLiveMode && isArchiveEnabled,
    queryFn: () =>
      fetchArchivedCases(workspaceId as string, role as "lawyer" | "client"),
  });

  const loadArchivedCases = useCallback(async () => {
    if (!isLiveMode) return;
    if (!isArchiveEnabled) {
      setEnabledArchiveScope(archiveScopeKey);
      return;
    }
    await refetchArchivedCases();
  }, [isLiveMode, isArchiveEnabled, archiveScopeKey, refetchArchivedCases]);

  const invalidateWorkspace = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: ["workspace-data", workspaceId],
    });
    void queryClient.invalidateQueries({
      queryKey: ["archived-cases", workspaceId],
    });
  }, [queryClient, workspaceId]);

  const refreshAll = useCallback(async () => {
    if (!isLiveMode) return;
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["workspace-data", workspaceId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["archived-cases", workspaceId],
      }),
    ]);
  }, [isLiveMode, queryClient, workspaceId]);

  // Refresh when returning to foreground and pause background polling
  useEffect(() => {
    if (!isLiveMode || !workspaceId || Platform.OS === "web") return;

    const sub = AppState.addEventListener("change", (nextState) => {
      const wasInactive = prevAppStateRef.current !== "active";
      prevAppStateRef.current = nextState;
      const nowActive = nextState === "active";
      setIsAppActive(nowActive);
      if (wasInactive && nowActive) {
        invalidateWorkspace();
      }
    });

    return () => {
      sub.remove();
    };
  }, [isLiveMode, workspaceId, invalidateWorkspace]);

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
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "case_state_history",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        () => invalidateWorkspace()
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn(`[supabase] Realtime channel ${status} for workspace ${workspaceId}`);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isLiveMode, workspaceId, invalidateWorkspace]);

  const cases = useMemo(
    () =>
      sortCasesByStateUpdatedDesc(
        isLiveMode
          ? (liveData ?? EMPTY_SNAPSHOT).cases
          : demoCases.filter((c) => c.status === "Відкрита")
      ),
    [isLiveMode, liveData, demoCases]
  );
  const archivedCases = useMemo(
    () =>
      sortCasesByStateUpdatedDesc(
        isLiveMode
          ? (liveArchivedCases ?? [])
          : demoCases.filter((c) => c.status === "Закрита")
      ),
    [isLiveMode, liveArchivedCases, demoCases]
  );
  const archivedCasesCount = useMemo(() => {
    if (isLiveMode) {
      return (liveData ?? EMPTY_SNAPSHOT).archivedCasesCount;
    }
    return demoCases.filter(
      (c) =>
        c.status === "Закрита" &&
        (role !== "client" ||
          !user?.id ||
          c.clientId === user.id ||
          c.clientIds.includes(user.id))
    ).length;
  }, [isLiveMode, liveData, demoCases, role, user]);
  const isLoadingArchive =
    isLiveMode && (isLoadingLiveArchive || isFetchingLiveArchive);
  const standaloneTasks = useMemo(
    () =>
      isLiveMode
        ? (liveData ?? EMPTY_SNAPSHOT).standaloneTasks
        : demoStandaloneTasks,
    [isLiveMode, liveData, demoStandaloneTasks]
  );
  const activeExtraTimeline =
    extraTimelineState && extraTimelineState.scope === archiveScopeKey
      ? extraTimelineState
      : null;

  const timeline = useMemo(() => {
    if (!isLiveMode) {
      return demoTimeline.slice(0, demoTimelineLimit);
    }
    const base = (liveData ?? EMPTY_SNAPSHOT).timeline;
    const extra = activeExtraTimeline?.items ?? [];
    if (extra.length === 0) return base;
    const seen = new Set(base.map((item) => item.id));
    const merged = [...base];
    for (const item of extra) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [isLiveMode, liveData, activeExtraTimeline, demoTimeline, demoTimelineLimit]);

  const hasMoreTimeline = isLiveMode
    ? (activeExtraTimeline?.hasMore ??
      (liveData ?? EMPTY_SNAPSHOT).hasMoreTimeline)
    : demoTimelineLimit < demoTimeline.length;

  const loadMoreTimeline = useCallback(async () => {
    if (!isLiveMode) {
      setDemoTimelineLimit((prev) => prev + TIMELINE_PAGE_SIZE);
      return;
    }
    if (!workspaceId || isLoadingMoreTimeline || !hasMoreTimeline) return;

    const lastItem = timeline[timeline.length - 1];
    const cursorIso = lastItem?.createdAtIso;
    if (!cursorIso) return;

    setIsLoadingMoreTimeline(true);
    try {
      const { data, error } = await supabase
        .from("timeline_events")
        .select("*")
        .eq("workspace_id", workspaceId)
        .lt("created_at", cursorIso)
        .order("created_at", { ascending: false })
        .limit(TIMELINE_PAGE_SIZE + 1);

      if (error) {
        toast.error("Помилка", "Не вдалося завантажити попередні події.");
        return;
      }

      const rows = data ?? [];
      const more = rows.length > TIMELINE_PAGE_SIZE;
      const pageItems = (more ? rows.slice(0, TIMELINE_PAGE_SIZE) : rows).map(
        mapTimelineRow
      );

      setExtraTimelineState((prev) => {
        const prevItems =
          prev && prev.scope === archiveScopeKey ? prev.items : [];
        return {
          scope: archiveScopeKey,
          items: [...prevItems, ...pageItems],
          hasMore: more,
        };
      });
    } finally {
      setIsLoadingMoreTimeline(false);
    }
  }, [
    isLiveMode,
    workspaceId,
    isLoadingMoreTimeline,
    hasMoreTimeline,
    timeline,
    archiveScopeKey,
  ]);
  const invoices = isLiveMode
    ? (liveData ?? EMPTY_SNAPSHOT).invoices
    : demoInvoices;
  const services = useMemo(
    () =>
      isLiveMode ? (liveData ?? EMPTY_SNAPSHOT).services : demoServices,
    [isLiveMode, liveData, demoServices]
  );
  const serviceCategories = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    const pushUnique = (cat: string) => {
      const trimmed = cat.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(trimmed);
    };
    DEFAULT_SERVICE_CATEGORIES.forEach(pushUnique);
    services.forEach((s) => pushUnique(s.category));
    customServiceCategories.forEach(pushUnique);
    return result;
  }, [services, customServiceCategories]);
  const addServiceCategory = useCallback((category: string) => {
    const trimmed = category.trim();
    if (!trimmed) return;
    setCustomServiceCategories((prev) =>
      prev.some((c) => c.toLowerCase() === trimmed.toLowerCase())
        ? prev
        : [...prev, trimmed]
    );
  }, []);
  const clients = useMemo(
    () =>
      isLiveMode
        ? (liveData ?? EMPTY_SNAPSHOT).clients
        : demoClients.filter((c) => !c.isAccessRestricted),
    [isLiveMode, liveData, demoClients]
  );
  const blockedClients = useMemo(
    () =>
      isLiveMode
        ? (liveData ?? EMPTY_SNAPSHOT).blockedClients
        : demoClients.filter((c) => Boolean(c.isAccessRestricted)),
    [isLiveMode, liveData, demoClients]
  );

  // Demo helper
  const addDemoTimelineEvent = (
    event: Omit<TimelineEvent, "id" | "date" | "time">
  ) => {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setDemoTimeline((prev) => [
      {
        id: `evt-${Date.now()}`,
        date: dateStr,
        time: timeStr,
        createdAtIso: now.toISOString(),
        ...event,
      },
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

    const now = new Date();
    const nowStr = `${now.toISOString().split("T")[0]} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const nowIso = now.toISOString();
    setDemoCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const existingHistory =
          c.stateHistory && c.stateHistory.length > 0
            ? c.stateHistory
            : c.currentPublicState.trim()
              ? [
                  {
                    id: `state-init-${c.id}`,
                    text: c.currentPublicState,
                    createdAt: c.stateUpdatedAt,
                    createdAtIso: c.stateUpdatedAtIso ?? nowIso,
                  },
                ]
              : [];
        return {
          ...c,
          currentPublicState: newState,
          stateUpdatedAt: nowStr,
          stateUpdatedAtIso: nowIso,
          stateHistory: [
            {
              id: `state-${Date.now()}`,
              text: newState,
              createdAt: nowStr,
              createdAtIso: nowIso,
            },
            ...existingHistory,
          ],
        };
      })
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

  const updateCaseStateHistoryEntry = (
    caseId: string,
    entryId: string,
    newText: string
  ) => {
    const trimmed = newText.trim();
    if (!trimmed) return;

    if (isLiveMode) {
      void supabase
        .from("case_state_history")
        .update({ state_text: trimmed })
        .eq("id", entryId)
        .eq("case_id", caseId)
        .then(({ error }) => {
          if (!handleDbError("updateCaseStateHistoryEntry", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const now = new Date();
    const nowStr = `${now.toISOString().split("T")[0]} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const nowIso = now.toISOString();
    setDemoCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const currentList =
          c.stateHistory && c.stateHistory.length > 0
            ? c.stateHistory
            : c.currentPublicState.trim()
              ? [
                  {
                    id: `current-${c.id}`,
                    text: c.currentPublicState,
                    createdAt: c.stateUpdatedAt,
                    createdAtIso: c.stateUpdatedAtIso ?? nowIso,
                  },
                ]
              : [];
        const updatedList = currentList.map((entry) =>
          entry.id === entryId
            ? {
                ...entry,
                text: trimmed,
                updatedAt: nowStr,
                updatedAtIso: nowIso,
              }
            : entry
        );
        const isLatest = updatedList[0]?.id === entryId;
        return {
          ...c,
          currentPublicState: isLatest ? trimmed : c.currentPublicState,
          stateHistory: updatedList,
        };
      })
    );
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

    const nowIso = new Date().toISOString();
    const nowStr = `${nowIso.split("T")[0]} ${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
    const newNote: CaseNote = {
      id: `note-${Date.now()}`,
      text: noteText,
      createdAt: nowStr,
      updatedAtIso: nowIso,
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
      type: "note",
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
      type: "note",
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

    const nowIso = new Date().toISOString();
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              notes: c.notes.map((n) =>
                n.id === noteId
                  ? { ...n, text: newText, updatedAtIso: nowIso }
                  : n
              ),
            }
          : c
      )
    );
  };

  const addCase: AppDataContextType["addCase"] = async (newCaseData) => {
    const requestedClientIds = Array.from(
      new Set(
        (newCaseData.clientIds && newCaseData.clientIds.length > 0
          ? newCaseData.clientIds
          : newCaseData.clientId
          ? [newCaseData.clientId]
          : []
        ).filter(Boolean)
      )
    );

    if (isLiveMode && workspaceId) {
      const validIds = requestedClientIds.filter((id) =>
        clients.some((c) => c.id === id)
      );

      if (validIds.length === 0) {
        const fallbackClient =
          clients.find(
            (c) =>
              (newCaseData.clientEmail &&
                c.email.toLowerCase() === newCaseData.clientEmail.toLowerCase()) ||
              c.name.toLowerCase() === newCaseData.clientName.toLowerCase()
          ) ?? clients[0];

        if (!fallbackClient) {
          toast.info(
            "Немає клієнта",
            "Спочатку запросіть клієнта у розділі «Клієнти», щоб прив'язати до нього справу."
          );
          return false;
        }
        validIds.push(fallbackClient.id);
      }

      const { data: insertedCase, error } = await supabase
        .from("cases")
        .insert({
          workspace_id: workspaceId,
          client_id: validIds[0],
          case_number: newCaseData.caseNumber,
          title: newCaseData.title,
          case_type: CASE_TYPE_TO_DB[newCaseData.caseType],
          status: CASE_STATUS_TO_DB[newCaseData.status ?? "Відкрита"],
          public_case_state:
            "Справу зареєстровано в системі, розпочато підготовку процесуальних документів.",
        })
        .select("id")
        .single();

      if (handleDbError("addCase", error) || !insertedCase) {
        return false;
      }

      const { error: ccError } = await supabase.from("case_clients").upsert(
        validIds.map((cid) => ({
          workspace_id: workspaceId,
          case_id: insertedCase.id,
          client_id: cid,
        })),
        { onConflict: "case_id,client_id", ignoreDuplicates: true }
      );

      if (ccError) {
        console.warn("[supabase] addCase case_clients:", ccError.message);
        if (validIds.length > 1) {
          toast.error(
            "Увага",
            "Справу створено, але додаткових клієнтів не вдалося прив'язати. Перевірте міграцію БД."
          );
        }
      }

      invalidateWorkspace();
      return true;
    }

    const now = new Date();
    const nowStr = `${now.toISOString().split("T")[0]} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const nowIso = now.toISOString();
    const newCaseId = `case-${Date.now()}`;
    const resolvedClients: CaseClientSummary[] =
      newCaseData.clients && newCaseData.clients.length > 0
        ? newCaseData.clients
        : requestedClientIds.length > 0
        ? requestedClientIds.map((id) => {
            const match = demoClients.find((c) => c.id === id);
            return {
              id,
              name: match?.name ?? newCaseData.clientName,
              phone: match?.phone ?? newCaseData.clientPhone ?? "",
              email: match?.email ?? newCaseData.clientEmail ?? "",
              avatarColorIndex: match?.avatarColorIndex,
            };
          })
        : [
            {
              id: newCaseData.clientId ?? "client-kovalenko",
              name: newCaseData.clientName,
              phone: newCaseData.clientPhone ?? "+380671112233",
              email: newCaseData.clientEmail ?? "client@example.com",
            },
          ];

    const primary = resolvedClients[0];
    const newCase: CaseItem = {
      id: newCaseId,
      caseNumber: newCaseData.caseNumber,
      title: newCaseData.title,
      caseType: newCaseData.caseType,
      clientId: primary.id,
      clientIds: resolvedClients.map((c) => c.id),
      clients: resolvedClients,
      clientName: resolvedClients.map((c) => c.name).join(", "),
      clientPhone: primary.phone,
      clientEmail: primary.email,
      googleDriveFolderUrl: "",
      currentPublicState:
        "Справу зареєстровано в системі, розпочато підготовку процесуальних документів.",
      stateUpdatedAt: nowStr,
      stateUpdatedAtIso: nowIso,
      stateHistory: [
        {
          id: `state-${Date.now()}`,
          text: "Справу зареєстровано в системі, розпочато підготовку процесуальних документів.",
          createdAt: nowStr,
          createdAtIso: nowIso,
        },
      ],
      internalNotes: "",
      notes: [],
      hearings: [],
      tasks: [],
      linkedServices: ["Комплексне представництво"],
      documents: [],
      invoicesCount: 0,
      status: newCaseData.status ?? "Відкрита",
    };
    setDemoCases((prev) => [newCase, ...prev]);
    addDemoTimelineEvent({
      title: `Створено нову справу № ${newCase.caseNumber}`,
      description: `${newCase.title} (Клієнт: ${newCase.clientName}).`,
      type: "case",
      caseId: newCaseId,
      clientId: newCase.clientId,
    });
    return true;
  };

  const updateCase: AppDataContextType["updateCase"] = async (
    caseId,
    updated
  ) => {
    const nextClientIds =
      updated.clientIds && updated.clientIds.length > 0
        ? Array.from(new Set(updated.clientIds.filter(Boolean)))
        : undefined;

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
      if (nextClientIds && nextClientIds.length > 0)
        payload.client_id = nextClientIds[0];

      if (Object.keys(payload).length > 0) {
        const { error } = await supabase
          .from("cases")
          .update(payload)
          .eq("id", caseId);
        if (handleDbError("updateCase", error)) {
          return false;
        }
      }

      if (nextClientIds && nextClientIds.length > 0 && workspaceId) {
        const { data: existingRows, error: fetchErr } = await supabase
          .from("case_clients")
          .select("client_id")
          .eq("case_id", caseId);

        if (handleDbError("updateCase fetch case_clients", fetchErr)) {
          return false;
        }

        const existingIds = (existingRows ?? []).map((r) => r.client_id);
        const existingSet = new Set(existingIds);
        const nextSet = new Set(nextClientIds);

        const toInsert = nextClientIds.filter((id) => !existingSet.has(id));
        const toDelete = existingIds.filter((id) => !nextSet.has(id));

        if (toInsert.length > 0) {
          const { error: insertErr } = await supabase
            .from("case_clients")
            .upsert(
              toInsert.map((cid) => ({
                workspace_id: workspaceId,
                case_id: caseId,
                client_id: cid,
              })),
              { onConflict: "case_id,client_id", ignoreDuplicates: true }
            );
          if (handleDbError("updateCase insert case_clients", insertErr)) {
            return false;
          }
        }

        if (toDelete.length > 0) {
          const { error: deleteErr } = await supabase
            .from("case_clients")
            .delete()
            .eq("case_id", caseId)
            .in("client_id", toDelete);
          if (handleDbError("updateCase delete case_clients", deleteErr)) {
            return false;
          }
        }
      }

      invalidateWorkspace();
      return true;
    }

    setDemoCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        let clientPatch: Partial<CaseItem> = {};
        if (nextClientIds && nextClientIds.length > 0) {
          const resolvedClients: CaseClientSummary[] =
            updated.clients && updated.clients.length > 0
              ? updated.clients
              : nextClientIds.map((id) => {
                  const match = demoClients.find((cl) => cl.id === id);
                  return {
                    id,
                    name: match?.name ?? "Клієнт",
                    phone: match?.phone ?? "",
                    email: match?.email ?? "",
                    avatarColorIndex: match?.avatarColorIndex,
                  };
                });
          const primary = resolvedClients[0];
          clientPatch = {
            clientId: primary.id,
            clientIds: resolvedClients.map((cl) => cl.id),
            clients: resolvedClients,
            clientName: resolvedClients.map((cl) => cl.name).join(", "),
            clientPhone: primary.phone,
            clientEmail: primary.email,
          };
        }
        return { ...c, ...updated, ...clientPatch };
      })
    );
    addDemoTimelineEvent({
      title: "Оновлено дані справи",
      description: "Внесено зміни в інформацію про справу.",
      type: "case",
      caseId,
    });
    return true;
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
        const existing = [...cases, ...archivedCases]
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
    dueDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
    status?: TaskStatus
  ) => {
    const isClient = role === "client";
    const resolvedStatus: TaskStatus =
      status ?? (isClient ? "На розгляді" : "Активна");

    if (isLiveMode && workspaceId && user) {
      const targetCase = [...cases, ...archivedCases].find(
        (c) => c.id === caseId
      );
      const clientId =
        role === "client" ? user.id : (targetCase?.clientId ?? user.id);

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
          status: TASK_STATUS_TO_DB[resolvedStatus],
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
      createdAtIso: new Date().toISOString(),
      status: resolvedStatus,
      isInternal: false,
      proposedByClient: isClient,
    };
    if (!caseId) {
      setDemoStandaloneTasks((prev) => [newTask, ...prev]);
      if (resolvedStatus !== "Чернетка") {
        addDemoTimelineEvent({
          title: isClient
            ? "Клієнт запропонував завдання"
            : "Додано задачу без справи",
          description: taskTitle,
          type: "task",
        });
      }
      return;
    }
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, tasks: [newTask, ...c.tasks] } : c
      )
    );
    if (resolvedStatus !== "Чернетка") {
      const targetCase = demoCases.find((c) => c.id === caseId);
      addDemoTimelineEvent({
        title: isClient
          ? `Клієнт запропонував завдання у справі № ${targetCase?.caseNumber ?? ""}`
          : `Додано задачу у справі № ${targetCase?.caseNumber ?? ""}`,
        description: taskTitle,
        type: "task",
        caseId,
        clientId: targetCase?.clientId,
      });
    }
  };

  const updateTaskInCase = (
    caseId: string,
    taskId: string,
    updated: Partial<TaskItem> & { caseId?: string }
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
      if (updated.caseId !== undefined) {
        payload.case_id = updated.caseId || null;
        if (updated.caseId && role !== "client") {
          const targetCase = [...cases, ...archivedCases].find(
            (c) => c.id === updated.caseId
          );
          if (targetCase?.clientId) {
            payload.client_id = targetCase.clientId;
          }
        }
      }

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

    const { caseId: nextCaseId, ...taskFields } = updated;
    const isMovingCase = nextCaseId !== undefined && nextCaseId !== caseId;

    if (!isMovingCase) {
      if (!caseId) {
        setDemoStandaloneTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, ...taskFields } : t))
        );
        return;
      }
      setDemoCases((prev) =>
        prev.map((c) =>
          c.id === caseId
            ? {
                ...c,
                tasks: c.tasks.map((t) =>
                  t.id === taskId ? { ...t, ...taskFields } : t
                ),
              }
            : c
        )
      );
      return;
    }

    const existingTask = !caseId
      ? demoStandaloneTasks.find((t) => t.id === taskId)
      : demoCases
          .find((c) => c.id === caseId)
          ?.tasks.find((t) => t.id === taskId);

    if (!existingTask) return;
    const movedTask: TaskItem = { ...existingTask, ...taskFields };

    if (!caseId) {
      setDemoStandaloneTasks((prev) => prev.filter((t) => t.id !== taskId));
    } else {
      setDemoCases((prev) =>
        prev.map((c) =>
          c.id === caseId
            ? { ...c, tasks: c.tasks.filter((t) => t.id !== taskId) }
            : c
        )
      );
    }

    if (!nextCaseId) {
      setDemoStandaloneTasks((prev) => [movedTask, ...prev]);
    } else {
      setDemoCases((prev) =>
        prev.map((c) =>
          c.id === nextCaseId
            ? { ...c, tasks: [movedTask, ...c.tasks] }
            : c
        )
      );
    }
  };

  const createInvoice: AppDataContextType["createInvoice"] = (data) => {
    if (isLiveMode && workspaceId) {
      const targetCase = [...cases, ...archivedCases].find(
        (c) => c.id === data.caseId
      );
      const clientId =
        data.clientId ?? targetCase?.clientId ?? clients[0]?.id;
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
          payment_link: data.paymentLink ?? null,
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
      clientId: data.clientId ?? targetCase?.clientId ?? "client-kovalenko",
      clientName: data.clientName,
      amount: data.amount,
      date: dateStr,
      dueDate: data.dueDate ?? "2026-11-20",
      status: data.status ?? "Виставлено",
      serviceTitle: data.serviceTitle,
      paymentLink: data.paymentLink ?? "https://pay.example.com/inv-new",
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
      clientId: data.clientId ?? targetCase?.clientId,
      entityId: newInvoice.id,
    });
  };

  const updateInvoice = (invoiceId: string, updated: Partial<InvoiceItem>) => {
    if (isLiveMode) {
      const payload: DbTables["invoices"]["Update"] = {};
      if (updated.number !== undefined) payload.invoice_number = updated.number;
      if (updated.serviceTitle !== undefined)
        payload.service_title = updated.serviceTitle;
      if (updated.amount !== undefined) payload.amount = updated.amount;
      if (updated.paidAmount !== undefined)
        payload.paid_amount = updated.paidAmount;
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
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const optimisticMsg = {
        id: `optimistic-${Date.now()}`,
        senderRole,
        senderName: user.name || (senderRole === "lawyer" ? "Адвокат" : "Клієнт"),
        senderAvatarColorIndex: user.avatarColorIndex,
        text,
        timestamp: timeStr,
        createdAtIso: now.toISOString(),
        isRead: false,
      };

      // Optimistically append message for instant feedback
      queryClient.setQueryData<WorkspaceSnapshot>(queryKey, (prev) => {
        if (!prev) return prev;
        const appendToList = (list: ClientContact[]) =>
          list.map((cl) =>
            cl.id === targetClientId
              ? {
                  ...cl,
                  lastMessage: text,
                  lastMessageTime: timeStr,
                  messages: [...cl.messages, optimisticMsg],
                }
              : cl
          );
        return {
          ...prev,
          clients: appendToList(prev.clients),
          blockedClients: appendToList(prev.blockedClients),
        };
      });

      void supabase
        .from("messages")
        .insert({
          workspace_id: workspaceId,
          client_id: targetClientId,
          sender_id: user.id,
          body: text,
        })
        .then(({ error }) => {
          handleDbError("sendMessage", error);
          invalidateWorkspace();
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
      createdAtIso: now.toISOString(),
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

  const editMessage = async (
    clientId: string,
    messageId: string,
    text: string
  ): Promise<{ error?: string }> => {
    const trimmed = text.trim();
    if (!trimmed) {
      return { error: "Повідомлення не може бути порожнім" };
    }

    if (isLiveMode && workspaceId && user) {
      const { error } = await supabase.rpc("edit_message", {
        p_message_id: messageId,
        p_body: trimmed,
      });
      if (error) {
        if (error.message.includes("Edit window expired")) {
          return {
            error: "Повідомлення можна редагувати лише протягом 10 хвилин",
          };
        }
        handleDbError("editMessage", error);
        return { error: "Не вдалося відредагувати повідомлення" };
      }
      invalidateWorkspace();
      return {};
    }

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const editedIso = now.toISOString();

    setDemoClients((prev) =>
      prev.map((cl) => {
        if (cl.id !== clientId) return cl;
        const updatedMessages = cl.messages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                text: trimmed,
                editedAt: timeStr,
                editedAtIso: editedIso,
              }
            : m
        );
        const lastMsg = updatedMessages[updatedMessages.length - 1];
        return {
          ...cl,
          lastMessage: lastMsg?.text ?? cl.lastMessage,
          messages: updatedMessages,
        };
      })
    );
    return {};
  };

  const markDialogRead = (clientId: string) => {
    if (isLiveMode && workspaceId && user) {
      const targetClientId = role === "client" ? user.id : clientId;

      // Optimistically clear unread badge immediately
      queryClient.setQueryData<WorkspaceSnapshot>(queryKey, (prev) => {
        if (!prev) return prev;
        const clearUnread = (list: ClientContact[]) =>
          list.map((cl) =>
            cl.id === targetClientId ? { ...cl, unreadCount: 0 } : cl
          );
        return {
          ...prev,
          clients: clearUnread(prev.clients),
          blockedClients: clearUnread(prev.blockedClients),
        };
      });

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
          client_private_label: newClient.privateLabel?.trim() || undefined,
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
      privateLabel: newClient.privateLabel?.trim() || undefined,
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

  const updateClientPrivateLabel: AppDataContextType["updateClientPrivateLabel"] =
    async (clientId, privateLabel) => {
      const normalized = privateLabel.trim().slice(0, 200);

      if (isLiveMode && workspaceId) {
        if (normalized) {
          const { error } = await supabase
            .from("client_private_labels")
            .upsert(
              {
                workspace_id: workspaceId,
                client_id: clientId,
                private_label: normalized,
              },
              { onConflict: "workspace_id,client_id" }
            );
          if (error) {
            return { error: error.message };
          }
        } else {
          const { error } = await supabase
            .from("client_private_labels")
            .delete()
            .eq("workspace_id", workspaceId)
            .eq("client_id", clientId);
          if (error) {
            return { error: error.message };
          }
        }
        invalidateWorkspace();
        return {};
      }

      setDemoClients((prev) =>
        prev.map((c) =>
          c.id === clientId
            ? { ...c, privateLabel: normalized || undefined }
            : c
        )
      );
      setDemoCases((prev) =>
        prev.map((c) => ({
          ...c,
          clients: c.clients.map((cl) =>
            cl.id === clientId
              ? { ...cl, privateLabel: normalized || undefined }
              : cl
          ),
        }))
      );
      return {};
    };

  const manageClientAccess = async (
    clientId: string,
    action: "block" | "restore"
  ) => {
    if (!isLiveMode || !workspaceId) {
      const restricted = action === "block";
      setDemoClients((prev) =>
        prev.map((c) =>
          c.id === clientId ? { ...c, isAccessRestricted: restricted } : c
        )
      );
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
          category: mapServiceCategoryToDb(newSrv.category),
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
        payload.category = mapServiceCategoryToDb(updated.category);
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

  const addDocumentToCase = (
    caseId: string,
    doc: { title: string; type: "Файл" | "Папка"; driveUrl: string }
  ) => {
    if (isLiveMode && workspaceId) {
      void supabase
        .from("case_documents")
        .insert({
          workspace_id: workspaceId,
          case_id: caseId,
          title: doc.title,
          doc_type: doc.type,
          drive_url: doc.driveUrl,
        })
        .then(({ error }) => {
          if (!handleDbError("addDocumentToCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    const newDoc = {
      id: `doc-${Date.now()}`,
      title: doc.title,
      type: doc.type,
      dateAdded: new Date().toISOString().slice(0, 10),
      driveUrl: doc.driveUrl,
    };
    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, documents: [newDoc, ...c.documents] } : c
      )
    );
  };

  const updateDocumentInCase = (
    caseId: string,
    docId: string,
    updated: { title?: string; type?: "Файл" | "Папка"; driveUrl?: string }
  ) => {
    if (isLiveMode) {
      const payload: DbTables["case_documents"]["Update"] = {};
      if (updated.title !== undefined) payload.title = updated.title;
      if (updated.type !== undefined) payload.doc_type = updated.type;
      if (updated.driveUrl !== undefined) payload.drive_url = updated.driveUrl;

      void supabase
        .from("case_documents")
        .update(payload)
        .eq("id", docId)
        .then(({ error }) => {
          if (!handleDbError("updateDocumentInCase", error)) {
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
              documents: c.documents.map((d) =>
                d.id === docId ? { ...d, ...updated } : d
              ),
            }
          : c
      )
    );
  };

  const deleteDocumentInCase = (caseId: string, docId: string) => {
    if (isLiveMode) {
      void supabase
        .from("case_documents")
        .update({ is_active: false, deleted_at: new Date().toISOString() })
        .eq("id", docId)
        .then(({ error }) => {
          if (!handleDbError("deleteDocumentInCase", error)) {
            invalidateWorkspace();
          }
        });
      return;
    }

    setDemoCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, documents: c.documents.filter((d) => d.id !== docId) }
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
    if (!caseId) {
      setDemoStandaloneTasks((prev) => prev.filter((t) => t.id !== taskId));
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
        archivedCases,
        archivedCasesCount,
        standaloneTasks,
        isLoadingArchive,
        loadArchivedCases,
        timeline,
        hasMoreTimeline,
        isLoadingMoreTimeline,
        loadMoreTimeline,
        invoices,
        services,
        serviceCategories,
        clients,
        blockedClients,
        isLoadingData,
        refreshAll,
        updateCasePublicState,
        updateCaseStateHistoryEntry,
        updateInternalNotes,
        addNoteToCase,
        updateNoteInCase,
        addCase,
        updateCase,
        addHearingToCase,
        updateHearingInCase,
        addDocumentToCase,
        updateDocumentInCase,
        deleteDocumentInCase,
        proposeTask,
        updateTaskInCase,
        createInvoice,
        updateInvoice,
        markInvoicePaid,
        cancelInvoice,
        sendMessage,
        editMessage,
        markDialogRead,
        addClient,
        updateClientPrivateLabel,
        manageClientAccess,
        addServiceCategory,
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
