import type {
  CaseDocument,
  CaseItem,
  CaseNote,
  CaseStateHistoryEntry,
  ChatMessage,
  HearingItem,
  InvoiceItem,
  InvoiceStatus,
  ServiceItem,
  TaskItem,
  TimelineEvent,
} from "@/data/mock-data";
import type { Database } from "@/types/database.types";

type DbEnums = Database["public"]["Enums"];
type DbTables = Database["public"]["Tables"];

export const CASE_TYPE_TO_UI: Record<DbEnums["case_type"], CaseItem["caseType"]> = {
  civil: "Цивільна",
  commercial: "Господарська",
  criminal: "Кримінальна",
  administrative: "Адміністративна",
};

export const CASE_TYPE_TO_DB: Record<CaseItem["caseType"], DbEnums["case_type"]> = {
  Цивільна: "civil",
  Господарська: "commercial",
  Кримінальна: "criminal",
  Адміністративна: "administrative",
};

export const CASE_STATUS_TO_UI: Record<DbEnums["case_status"], CaseItem["status"]> = {
  open: "Відкрита",
  closed: "Закрита",
};

export const CASE_STATUS_TO_DB: Record<CaseItem["status"], DbEnums["case_status"]> = {
  Відкрита: "open",
  Закрита: "closed",
};

export const HEARING_FORMAT_TO_UI: Record<
  DbEnums["hearing_format"],
  HearingItem["format"]
> = {
  in_person: "Очно",
  video_conference: "В режимі ВКЗ",
};

export const HEARING_FORMAT_TO_DB: Record<
  HearingItem["format"],
  DbEnums["hearing_format"]
> = {
  Очно: "in_person",
  "В режимі ВКЗ": "video_conference",
};

export const HEARING_STATUS_TO_UI: Record<
  DbEnums["hearing_status"],
  HearingItem["status"]
> = {
  scheduled: "Заплановано",
  completed: "Відбулося",
  postponed: "Перенесено",
  cancelled: "Скасовано",
};

export const HEARING_STATUS_TO_DB: Record<
  HearingItem["status"],
  DbEnums["hearing_status"]
> = {
  Заплановано: "scheduled",
  Відбулося: "completed",
  Перенесено: "postponed",
  Скасовано: "cancelled",
};

export const TASK_STATUS_TO_UI: Record<DbEnums["task_status"], TaskItem["status"]> = {
  draft: "Чернетка",
  pending_approval: "На розгляді",
  todo: "Активна",
  in_progress: "Активна",
  done: "Виконано",
  rejected: "Відхилена",
};

export const TASK_STATUS_TO_DB: Record<TaskItem["status"], DbEnums["task_status"]> = {
  Чернетка: "draft",
  "На розгляді": "pending_approval",
  Активна: "in_progress",
  Виконано: "done",
  Відхилена: "rejected",
};

export const SERVICE_CATEGORY_TO_UI: Record<string, string> = {
  litigation: "Судовий процес",
  consultations: "Консультації",
  documents: "Документи",
  investigative: "Слідчі дії",
};

export const SERVICE_CATEGORY_TO_DB: Record<string, string> = {
  "Судовий процес": "litigation",
  Консультації: "consultations",
  Документи: "documents",
  "Слідчі дії": "investigative",
};

export function mapServiceCategoryFromDb(raw: string): string {
  return SERVICE_CATEGORY_TO_UI[raw] ?? raw;
}

export function mapServiceCategoryToDb(category: string): string {
  const trimmed = category.trim();
  return SERVICE_CATEGORY_TO_DB[trimmed] ?? trimmed;
}

export const INVOICE_STATUS_TO_UI: Record<
  DbEnums["invoice_status"],
  InvoiceStatus
> = {
  draft: "Виставлено",
  issued: "Виставлено",
  paid: "Сплачено",
  partially_paid: "Частково сплачено",
  overdue: "Прострочено",
  cancelled: "Скасовано",
};

export const INVOICE_STATUS_TO_DB: Record<
  InvoiceStatus,
  DbEnums["invoice_status"]
> = {
  Виставлено: "issued",
  Сплачено: "paid",
  "Частково сплачено": "partially_paid",
  Прострочено: "overdue",
  Скасовано: "cancelled",
};

export function formatIsoDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function formatIsoTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatIsoDateTime(iso?: string | null): string {
  if (!iso) return "";
  return `${formatIsoDate(iso)} ${formatIsoTime(iso)}`.trim();
}

/**
 * Parses UI date (`YYYY-MM-DD`) and time (`HH:MM` or `HH:MM - HH:MM`)
 * into ISO timestamps for PostgreSQL `timestamptz`.
 */
export function buildHearingTimestamps(
  dateStr: string,
  timeStr: string
): { starts_at: string; ends_at: string | null } {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())
    ? dateStr.trim()
    : new Date().toISOString().slice(0, 10);

  const parts = timeStr.split("-").map((s) => s.trim());
  const startClock = /^\d{1,2}:\d{2}$/.test(parts[0] ?? "")
    ? parts[0].padStart(5, "0")
    : "10:00";
  const startsAt = new Date(`${safeDate}T${startClock}:00`).toISOString();

  let endsAt: string | null = null;
  if (parts[1] && /^\d{1,2}:\d{2}$/.test(parts[1])) {
    endsAt = new Date(`${safeDate}T${parts[1].padStart(5, "0")}:00`).toISOString();
  }

  return { starts_at: startsAt, ends_at: endsAt };
}

export function mapHearingRow(row: DbTables["hearings"]["Row"]): HearingItem {
  const startClock = formatIsoTime(row.starts_at);
  const endClock = row.ends_at ? formatIsoTime(row.ends_at) : "";
  return {
    id: row.id,
    hearingType: row.hearing_type ?? undefined,
    date: formatIsoDate(row.starts_at),
    time: endClock ? `${startClock} - ${endClock}` : startClock,
    court: row.court_name,
    room: row.courtroom ?? "",
    address: row.court_address ?? undefined,
    videoConferenceUrl: row.video_conference_url ?? undefined,
    format: HEARING_FORMAT_TO_UI[row.format],
    judge: row.judge ?? undefined,
    status: HEARING_STATUS_TO_UI[row.status],
  };
}

export function mapTaskRow(row: DbTables["tasks"]["Row"]): TaskItem {
  return {
    id: row.id,
    title: row.title,
    dueDate: formatIsoDate(row.due_date),
    createdAtIso: row.created_at,
    status: TASK_STATUS_TO_UI[row.status],
    isInternal: row.visibility === "internal",
    proposedByClient: row.proposed_by_client,
  };
}

export function mapCaseStateHistoryRow(
  row: DbTables["case_state_history"]["Row"]
): CaseStateHistoryEntry {
  return {
    id: row.id,
    text: row.state_text,
    createdAt: formatIsoDateTime(row.created_at),
    createdAtIso: row.created_at,
    updatedAt: row.updated_at ? formatIsoDateTime(row.updated_at) : undefined,
    updatedAtIso: row.updated_at ?? undefined,
  };
}

export function mapNoteRow(row: DbTables["case_notes"]["Row"]): CaseNote {
  return {
    id: row.id,
    text: row.content,
    createdAt: formatIsoDateTime(row.created_at),
    updatedAtIso: row.updated_at ?? row.created_at,
  };
}

export function mapDocumentRow(
  row: DbTables["case_documents"]["Row"]
): CaseDocument {
  return {
    id: row.id,
    title: row.title,
    type: row.doc_type,
    dateAdded: formatIsoDate(row.created_at),
    driveUrl: row.drive_url,
  };
}

export function mapServiceRow(
  row: DbTables["services_catalog"]["Row"]
): ServiceItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: mapServiceCategoryFromDb(row.category),
    subcategory: row.subcategory ?? undefined,
    price: Number(row.price),
    priceNote: row.price_note ?? undefined,
  };
}

export function mapInvoiceRow(
  row: DbTables["invoices"]["Row"],
  caseMap: Map<string, DbTables["cases"]["Row"]>,
  profileMap: Map<string, DbTables["profiles"]["Row"]>
): InvoiceItem {
  const c = row.case_id ? caseMap.get(row.case_id) : undefined;
  const p = profileMap.get(row.client_id);
  return {
    id: row.id,
    number: row.invoice_number,
    caseId: row.case_id ?? "",
    caseTitle: c ? `Справа № ${c.case_number}` : "Юридична справа",
    clientId: row.client_id,
    clientName: p?.full_name ?? "Клієнт",
    amount: Number(row.amount),
    paidAmount: row.paid_amount != null ? Number(row.paid_amount) : undefined,
    date: row.issued_date,
    dueDate: row.due_date ?? "",
    status: INVOICE_STATUS_TO_UI[row.status],
    serviceTitle: row.service_title,
    paymentLink: row.payment_link ?? undefined,
    iban: row.iban_details ?? undefined,
  };
}

export function mapTimelineRow(
  row: DbTables["timeline_events"]["Row"]
): TimelineEvent {
  return {
    id: row.id,
    date: formatIsoDate(row.created_at),
    time: formatIsoTime(row.created_at),
    createdAtIso: row.created_at,
    title: row.title,
    description: row.description ?? "",
    type: row.event_type,
    lawyerOnly: row.lawyer_only,
    caseId: row.case_id ?? undefined,
    clientId: row.client_id ?? undefined,
    entityId: row.entity_id ?? undefined,
  };
}

export function mapMessageRow(
  row: DbTables["messages"]["Row"],
  lawyerIds: Set<string>,
  profileMap: Map<string, DbTables["profiles"]["Row"]>
): ChatMessage {
  const isLawyer = lawyerIds.has(row.sender_id);
  const sender = profileMap.get(row.sender_id);
  return {
    id: row.id,
    senderRole: isLawyer ? "lawyer" : "client",
    senderName: sender?.full_name ?? (isLawyer ? "Адвокат" : "Клієнт"),
    senderAvatarColorIndex: sender?.avatar_color_index,
    text: row.body,
    timestamp: formatIsoTime(row.created_at),
    createdAtIso: row.created_at,
    editedAt: row.edited_at ? formatIsoTime(row.edited_at) : undefined,
    editedAtIso: row.edited_at ?? undefined,
    isRead: Boolean(row.read_at),
  };
}
