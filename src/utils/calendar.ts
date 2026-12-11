import { HearingItem } from "@/data/mock-data";
import * as Calendar from "expo-calendar";
import { Platform } from "react-native";

function parseDateParts(dateStr: string): [number, number, number] | null {
  const trimmed = dateStr.trim();
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    return [Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3])];
  }

  const dmyMatch = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    return [Number(dmyMatch[3]), Number(dmyMatch[2]), Number(dmyMatch[1])];
  }

  return null;
}

function parseTimeParts(timeStr: string): {
  startHour: number;
  startMin: number;
  endHour?: number;
  endMin?: number;
} {
  const matches = [...timeStr.matchAll(/(\d{1,2}):(\d{2})/g)];
  const startHour = matches[0] ? Number(matches[0][1]) : 9;
  const startMin = matches[0] ? Number(matches[0][2]) : 0;
  const endHour = matches[1] ? Number(matches[1][1]) : undefined;
  const endMin = matches[1] ? Number(matches[1][2]) : undefined;

  return { startHour, startMin, endHour, endMin };
}

function buildHearingDateRange(
  dateStr: string,
  timeStr: string
): { startDate: Date; endDate: Date } | null {
  const dateParts = parseDateParts(dateStr);
  if (!dateParts) return null;

  const [year, month, day] = dateParts;
  const { startHour, startMin, endHour, endMin } = parseTimeParts(timeStr);

  const startDate = new Date(year, month - 1, day, startHour, startMin, 0, 0);
  if (Number.isNaN(startDate.getTime())) return null;

  let endDate: Date;
  if (endHour !== undefined && endMin !== undefined) {
    endDate = new Date(year, month - 1, day, endHour, endMin, 0, 0);
    if (Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
    }
  } else {
    endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
  }

  return { startDate, endDate };
}

async function getTargetCalendar(): Promise<Calendar.ExpoCalendar | null> {
  if (Platform.OS === "ios") {
    try {
      const defaultCal = Calendar.getDefaultCalendarSync();
      if (defaultCal) return defaultCal;
    } catch {
      // Fallback to listing calendars below
    }
  }

  const calendars = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
  const writable = calendars.filter((cal) => cal.allowsModifications);
  const primary = writable.find((cal) => cal.isPrimary);
  return primary ?? writable[0] ?? calendars[0] ?? null;
}

export interface ExportHearingsResult {
  added: number;
  skipped: number;
  error?: string;
}

export async function exportHearingsToDeviceCalendar(
  hearings: HearingItem[],
  caseNumber?: string
): Promise<ExportHearingsResult> {
  if (Platform.OS === "web") {
    return {
      added: 0,
      skipped: hearings.length,
      error: "Додавання до календаря доступне лише на мобільному пристрої.",
    };
  }

  try {
    const permission = await Calendar.requestCalendarPermissions();
    if (permission.status !== "granted") {
      return {
        added: 0,
        skipped: hearings.length,
        error: "Немає дозволу на доступ до календаря телефону.",
      };
    }

    const targetCalendar = await getTargetCalendar();
    if (!targetCalendar) {
      return {
        added: 0,
        skipped: hearings.length,
        error: "На пристрої не знайдено доступного календаря.",
      };
    }

    let added = 0;
    let skipped = 0;

    for (const h of hearings) {
      const range = buildHearingDateRange(h.date, h.time);
      if (!range) {
        skipped += 1;
        continue;
      }

      const baseTitle = h.hearingType?.trim() || "Судове засідання";
      const title = caseNumber ? `${baseTitle} (№ ${caseNumber})` : baseTitle;
      const location = [h.court, h.address, h.room]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(", ");

      const notesParts = [
        `Формат: ${h.format}`,
        h.judge ? `Суддя: ${h.judge}` : null,
        h.videoConferenceUrl ? `ВКЗ: ${h.videoConferenceUrl}` : null,
        `Статус: ${h.status}`,
      ].filter(Boolean);

      await targetCalendar.createEvent({
        title,
        startDate: range.startDate,
        endDate: range.endDate,
        location: location || undefined,
        notes: notesParts.join("\n"),
        alarms: [{ relativeOffset: -60 }],
      });
      added += 1;
    }

    return { added, skipped };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Не вдалося додати засідання до календаря.";
    return {
      added: 0,
      skipped: hearings.length,
      error: message,
    };
  }
}
