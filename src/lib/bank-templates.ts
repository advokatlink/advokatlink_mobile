import { useRole } from "@/context/role-context";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Database } from "@/types/database.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";

export interface BankTemplate {
  id: string;
  name: string;
  recipient: string;
  edrpou?: string;
  bankName?: string;
  iban: string;
  paymentPurpose?: string;
  paymentLink?: string;
  isDefault: boolean;
}

type BankTemplateRow =
  Database["public"]["Tables"]["workspace_bank_templates"]["Row"];

function mapRowToBankTemplate(row: BankTemplateRow): BankTemplate {
  return {
    id: row.id,
    name: row.name,
    recipient: row.recipient,
    edrpou: row.edrpou ?? undefined,
    bankName: row.bank_name ?? undefined,
    iban: row.iban,
    paymentPurpose: row.payment_purpose ?? undefined,
    paymentLink: row.payment_link ?? undefined,
    isDefault: row.is_default,
  };
}

export interface BankDetailsInput {
  iban?: string;
  recipient?: string;
  edrpou?: string;
  bankName?: string;
  paymentPurpose?: string;
}

export function formatBankDetails(details: BankDetailsInput): string {
  const parts: string[] = [];
  if (details.iban?.trim()) {
    parts.push(details.iban.trim());
  }
  if (details.recipient?.trim()) {
    parts.push(`Отримувач: ${details.recipient.trim()}`);
  }
  if (details.edrpou?.trim()) {
    parts.push(`ЄДРПОУ/ІПН: ${details.edrpou.trim()}`);
  }
  if (details.bankName?.trim()) {
    parts.push(`Банк: ${details.bankName.trim()}`);
  }
  if (details.paymentPurpose?.trim()) {
    parts.push(`Призначення: ${details.paymentPurpose.trim()}`);
  }
  return parts.join("\n");
}

export function formatBankTemplateDetails(template: BankTemplate): string {
  return formatBankDetails(template);
}

// Shared reactive in-memory store for Demo Mode so all screens stay in sync immediately
let demoTemplatesStore: BankTemplate[] = [];
const demoListeners = new Set<() => void>();

function updateDemoStore(updater: (prev: BankTemplate[]) => BankTemplate[]) {
  demoTemplatesStore = updater(demoTemplatesStore);
  demoListeners.forEach((fn) => fn());
}

export function useBankTemplates() {
  const { workspaceId, isDemoMode, role } = useRole();
  const queryClient = useQueryClient();
  const isLiveMode =
    !isDemoMode && isSupabaseConfigured && Boolean(workspaceId);

  const [demoList, setDemoList] = useState<BankTemplate[]>(demoTemplatesStore);

  useEffect(() => {
    if (isLiveMode) return;
    const listener = () => setDemoList([...demoTemplatesStore]);
    demoListeners.add(listener);
    return () => {
      demoListeners.delete(listener);
    };
  }, [isLiveMode]);

  const queryKey = useMemo(
    () => ["bank-templates", workspaceId ?? "none"] as const,
    [workspaceId],
  );

  const { data: liveTemplates = [], isLoading } = useQuery({
    queryKey,
    enabled: isLiveMode && role === "lawyer",
    queryFn: async (): Promise<BankTemplate[]> => {
      if (!workspaceId) return [];
      const { data, error } = await supabase
        .from("workspace_bank_templates")
        .select("*")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("[bank-templates] Failed to load:", error.message);
        throw error;
      }
      return (data ?? []).map(mapRowToBankTemplate);
    },
  });

  const templates = isLiveMode ? liveTemplates : demoList;

  const invalidate = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);

  const addTemplate = useCallback(
    async (input: Omit<BankTemplate, "id">): Promise<{ error?: string }> => {
      if (!isLiveMode || !workspaceId) {
        const id = `bank-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        updateDemoStore((prev) => {
          const shouldBeDefault = input.isDefault || prev.length === 0;
          const base = shouldBeDefault
            ? prev.map((t) => ({ ...t, isDefault: false }))
            : prev;
          return [{ ...input, id, isDefault: shouldBeDefault }, ...base];
        });
        return {};
      }

      const shouldBeDefault = input.isDefault || liveTemplates.length === 0;

      if (shouldBeDefault) {
        const { error: resetErr } = await supabase
          .from("workspace_bank_templates")
          .update({ is_default: false })
          .eq("workspace_id", workspaceId)
          .eq("is_active", true)
          .eq("is_default", true);
        if (resetErr) {
          return { error: resetErr.message };
        }
      }

      const { error } = await supabase.from("workspace_bank_templates").insert({
        workspace_id: workspaceId,
        name: input.name,
        recipient: input.recipient,
        edrpou: input.edrpou ?? null,
        bank_name: input.bankName ?? null,
        iban: input.iban,
        payment_purpose: input.paymentPurpose ?? null,
        payment_link: input.paymentLink ?? null,
        is_default: shouldBeDefault,
      });

      if (error) {
        return { error: error.message };
      }

      await invalidate();
      return {};
    },
    [isLiveMode, workspaceId, liveTemplates.length, invalidate],
  );

  const updateTemplate = useCallback(
    async (
      id: string,
      patch: Partial<Omit<BankTemplate, "id">>,
    ): Promise<{ error?: string }> => {
      if (!isLiveMode || !workspaceId) {
        updateDemoStore((prev) =>
          prev.map((t) => {
            if (t.id === id) return { ...t, ...patch };
            if (patch.isDefault) return { ...t, isDefault: false };
            return t;
          }),
        );
        return {};
      }

      if (patch.isDefault) {
        const { error: resetErr } = await supabase
          .from("workspace_bank_templates")
          .update({ is_default: false })
          .eq("workspace_id", workspaceId)
          .eq("is_active", true)
          .neq("id", id);
        if (resetErr) {
          return { error: resetErr.message };
        }
      }

      const payload: Database["public"]["Tables"]["workspace_bank_templates"]["Update"] =
        {};
      if (patch.name !== undefined) payload.name = patch.name;
      if (patch.recipient !== undefined) payload.recipient = patch.recipient;
      if (patch.edrpou !== undefined) payload.edrpou = patch.edrpou || null;
      if (patch.bankName !== undefined) {
        payload.bank_name = patch.bankName || null;
      }
      if (patch.iban !== undefined) payload.iban = patch.iban;
      if (patch.paymentPurpose !== undefined) {
        payload.payment_purpose = patch.paymentPurpose || null;
      }
      if (patch.paymentLink !== undefined) {
        payload.payment_link = patch.paymentLink || null;
      }
      if (patch.isDefault !== undefined) payload.is_default = patch.isDefault;

      const { error } = await supabase
        .from("workspace_bank_templates")
        .update(payload)
        .eq("id", id)
        .eq("workspace_id", workspaceId);

      if (error) {
        return { error: error.message };
      }

      await invalidate();
      return {};
    },
    [isLiveMode, workspaceId, invalidate],
  );

  const deleteTemplate = useCallback(
    async (id: string): Promise<{ error?: string }> => {
      if (!isLiveMode || !workspaceId) {
        updateDemoStore((prev) => {
          const filtered = prev.filter((t) => t.id !== id);
          if (filtered.length > 0 && !filtered.some((t) => t.isDefault)) {
            filtered[0] = { ...filtered[0], isDefault: true };
          }
          return filtered;
        });
        return {};
      }

      const { error } = await supabase
        .from("workspace_bank_templates")
        .update({
          is_active: false,
          is_default: false,
          deleted_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("workspace_id", workspaceId);

      if (error) {
        return { error: error.message };
      }

      // If we deleted the default template, promote the next active one
      const remaining = liveTemplates.filter((t) => t.id !== id);
      if (remaining.length > 0 && !remaining.some((t) => t.isDefault)) {
        await supabase
          .from("workspace_bank_templates")
          .update({ is_default: true })
          .eq("id", remaining[0].id)
          .eq("workspace_id", workspaceId);
      }

      await invalidate();
      return {};
    },
    [isLiveMode, workspaceId, liveTemplates, invalidate],
  );

  const setDefaultTemplate = useCallback(
    async (id: string): Promise<{ error?: string }> => {
      return updateTemplate(id, { isDefault: true });
    },
    [updateTemplate],
  );

  const defaultTemplate =
    templates.find((t) => t.isDefault) ?? templates[0] ?? null;

  return {
    templates,
    defaultTemplate,
    isLoaded: !isLoading,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    setDefaultTemplate,
  };
}
