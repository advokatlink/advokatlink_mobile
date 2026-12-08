import { useEffect, useState } from "react";
import { Text, TextProps } from "../text";

function parseDateValue(
  value: string | Date | number | null | undefined,
): Date | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  // Handle "YYYY-MM-DD HH:MM" or "YYYY-MM-DD HH:MM:SS" safely in Hermes/JSC
  const localDateTimeMatch =
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (localDateTimeMatch) {
    const [, y, m, d, hh, mm, ss] = localDateTimeMatch;
    const parsed = new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      ss ? Number(ss) : 0,
    );
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  // Handle date-only "YYYY-MM-DD"
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    const parsed = new Date(Number(y), Number(m) - 1, Number(d));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function pluralUk(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

/**
 * Formats a date/time into a concise Ukrainian relative time string
 * (e.g. "щойно", "5 хв тому", "2 год тому", "1 день тому", "3 тиж тому", "2 міс тому").
 */
export function formatRelativeTime(
  value: string | Date | number | null | undefined,
  nowMs: number = Date.now(),
): string {
  const date = parseDateValue(value);
  if (!date) {
    return typeof value === "string" ? value : "";
  }

  const diffSec = Math.floor((nowMs - date.getTime()) / 1000);
  if (diffSec < 60) {
    return "щойно";
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin} хв тому`;
  }

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours} год тому`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays} ${pluralUk(diffDays, "день", "дні", "днів")} тому`;
  }

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffDays < 30) {
    return `${diffWeeks} ${pluralUk(diffWeeks, "тиждень", "тижні", "тижнів")} тому`;
  }

  const diffMonths = Math.floor(diffDays / 30);
  if (diffDays < 365) {
    return `${diffMonths} міс тому`;
  }

  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears} ${pluralUk(diffYears, "рік", "роки", "років")} тому`;
}

export interface RelativeTimeProps extends Omit<TextProps, "children"> {
  date: string | Date | number | null | undefined;
  /** Optional prefix, e.g. "Оновлено:" */
  prefix?: string;
  /** Auto-update interval in ms (defaults to 60s; pass 0 to disable) */
  refreshIntervalMs?: number;
}

export function RelativeTime({
  date,
  prefix,
  refreshIntervalMs = 60_000,
  size,
  ...textProps
}: RelativeTimeProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs <= 0) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, refreshIntervalMs);
    return () => clearInterval(timer);
  }, [refreshIntervalMs]);

  const formatted = formatRelativeTime(date, nowMs);
  if (!formatted) return null;

  return (
    <Text size={size} {...textProps}>
      {prefix ? `${prefix} ${formatted}` : formatted}
    </Text>
  );
}
