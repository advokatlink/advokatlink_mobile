import { createAdminClient } from "../_shared/supabase-admin.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

/**
 * Privacy-safe Expo Push sender.
 * NEVER includes client names, case numbers, amounts, or message text on the lock screen.
 * Designed to be triggered by Supabase Database Webhooks or internal server calls.
 */

interface WebhookPayload {
  type: "INSERT" | "UPDATE";
  table: "messages" | "cases" | "hearings" | "tasks" | "invoices" | "proposals";
  record: Record<string, unknown>;
  old_record?: Record<string, unknown> | null;
}

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

async function getCaseClientIds(
  admin: ReturnType<typeof createAdminClient>,
  workspaceId: string,
  caseId: string,
  fallbackClientId?: string
): Promise<string[]> {
  const ids = new Set<string>();
  if (fallbackClientId) ids.add(fallbackClientId);

  if (caseId) {
    const [{ data: ccRows }, { data: caseRow }] = await Promise.all([
      admin
        .from("case_clients")
        .select("client_id")
        .eq("workspace_id", workspaceId)
        .eq("case_id", caseId),
      fallbackClientId
        ? Promise.resolve({ data: null })
        : admin
            .from("cases")
            .select("client_id")
            .eq("id", caseId)
            .maybeSingle(),
    ]);

    for (const row of ccRows ?? []) {
      if (row.client_id) ids.add(String(row.client_id));
    }
    if (caseRow?.client_id) {
      ids.add(String(caseRow.client_id));
    }
  }

  return Array.from(ids);
}

async function sendExpoPush(
  tokens: string[],
  title: string,
  body: string,
  data: Record<string, unknown>
) {
  if (tokens.length === 0) return { sent: 0, invalidTokens: [] as string[] };

  const messages = tokens.map((to) => ({
    to,
    sound: "default",
    title,
    body,
    data,
  }));

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const expoAccessToken = Deno.env.get("EXPO_ACCESS_TOKEN");
  if (expoAccessToken) {
    headers.Authorization = `Bearer ${expoAccessToken}`;
  }

  const res = await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(messages),
  });

  const json = await res.json();
  const invalidTokens: string[] = [];
  if (Array.isArray(json?.data)) {
    json.data.forEach((ticket: { status?: string; details?: { error?: string } }, idx: number) => {
      if (ticket?.status === "error" && ticket?.details?.error === "DeviceNotRegistered") {
        invalidTokens.push(tokens[idx]);
      }
    });
  }

  return { sent: tokens.length, invalidTokens };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  // Optional webhook secret verification
  const expectedSecret = Deno.env.get("WEBHOOK_SECRET");
  if (expectedSecret) {
    const provided = req.headers.get("x-webhook-secret");
    if (provided !== expectedSecret) {
      return errorResponse("Unauthorized webhook", 401);
    }
  }

  try {
    const admin = createAdminClient();
    const payload = (await req.json()) as WebhookPayload;
    const { table, type, record, old_record } = payload;

    const workspaceId = String(record.workspace_id ?? "");
    if (!workspaceId) return jsonResponse({ skipped: "no workspace_id" });

    let recipientUserIds: string[] = [];
    let body = "Оновлення у додатку «Мій адвокат»";
    let pushType = "general";

    if (table === "messages" && type === "INSERT") {
      const senderId = String(record.sender_id ?? "");
      const clientId = String(record.client_id ?? "");
      body = "Нове повідомлення у додатку «Мій адвокат»";
      pushType = "message";

      if (senderId === clientId) {
        // Notify workspace lawyer(s)
        const { data: lawyers } = await admin
          .from("workspace_members")
          .select("user_id")
          .eq("workspace_id", workspaceId)
          .eq("role", "lawyer")
          .eq("is_active", true);
        recipientUserIds = (lawyers ?? []).map((l) => l.user_id);
      } else {
        recipientUserIds = [clientId];
      }
    } else if (
      table === "cases" &&
      type === "UPDATE" &&
      record.public_case_state !== old_record?.public_case_state
    ) {
      recipientUserIds = await getCaseClientIds(
        admin,
        workspaceId,
        String(record.id ?? ""),
        record.client_id ? String(record.client_id) : undefined
      );
      body = "Оновлено стан вашої справи";
      pushType = "case_state";
    } else if (table === "hearings") {
      recipientUserIds = await getCaseClientIds(
        admin,
        workspaceId,
        String(record.case_id ?? "")
      );
      if (recipientUserIds.length > 0) {
        body = "Оновлення у розкладі засідань";
        pushType = "hearing";
      }
    } else if (table === "tasks" && type === "INSERT") {
      if (record.visibility === "internal") {
        return jsonResponse({ skipped: "internal task" });
      }
      if (record.status === "draft") {
        return jsonResponse({ skipped: "draft task" });
      }
      if (record.proposed_by_client) {
        const { data: lawyers } = await admin
          .from("workspace_members")
          .select("user_id")
          .eq("workspace_id", workspaceId)
          .eq("role", "lawyer")
          .eq("is_active", true);
        recipientUserIds = (lawyers ?? []).map((l) => l.user_id);
        body = "Нова пропозиція завдання від клієнта";
        pushType = "task_proposal";
      } else {
        recipientUserIds = [String(record.client_id ?? "")];
        body = "Додано нове завдання у кабінеті";
        pushType = "task";
      }
    } else if (
      table === "tasks" &&
      type === "UPDATE" &&
      old_record?.status === "draft" &&
      record.status === "pending_approval"
    ) {
      if (record.visibility === "internal") {
        return jsonResponse({ skipped: "internal task" });
      }
      const { data: lawyers } = await admin
        .from("workspace_members")
        .select("user_id")
        .eq("workspace_id", workspaceId)
        .eq("role", "lawyer")
        .eq("is_active", true);
      recipientUserIds = (lawyers ?? []).map((l) => l.user_id);
      body = "Нова пропозиція завдання від клієнта";
      pushType = "task_proposal";
    } else if (table === "invoices") {
      if (record.status === "draft") return jsonResponse({ skipped: "draft invoice" });
      recipientUserIds = [String(record.client_id ?? "")];
      body =
        record.status === "paid"
          ? "Статус оплати оновлено"
          : "Новий документ у розділі «Оплата та послуги»";
      pushType = "invoice";
    } else if (table === "proposals" && record.status === "sent") {
      recipientUserIds = [String(record.client_id ?? "")];
      body = "Новий документ у розділі «Оплата та послуги»";
      pushType = "proposal";
    } else {
      return jsonResponse({ skipped: "unhandled event" });
    }

    recipientUserIds = Array.from(new Set(recipientUserIds.filter(Boolean)));
    if (recipientUserIds.length === 0) {
      return jsonResponse({ skipped: "no recipients" });
    }

    const { data: tokenRows } = await admin
      .from("device_push_tokens")
      .select("expo_push_token")
      .in("user_id", recipientUserIds)
      .eq("is_active", true);

    const tokens = (tokenRows ?? []).map((t) => t.expo_push_token);
    const result = await sendExpoPush(tokens, "Мій адвокат", body, {
      type: pushType,
      workspaceId,
    });

    if (result.invalidTokens.length > 0) {
      await admin
        .from("device_push_tokens")
        .update({ is_active: false })
        .in("expo_push_token", result.invalidTokens);
    }

    return jsonResponse({ sent: result.sent, deactivated: result.invalidTokens.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
