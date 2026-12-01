import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireWorkspaceLawyer } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

interface ManageClientAccessPayload {
  workspace_id: string;
  client_id: string;
  action: "block" | "restore";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const admin = createAdminClient();
    const body = (await req.json()) as Partial<ManageClientAccessPayload>;

    if (
      !body.workspace_id ||
      !body.client_id ||
      (body.action !== "block" && body.action !== "restore")
    ) {
      return errorResponse(
        "workspace_id, client_id, and action ('block' | 'restore') are required",
        400
      );
    }

    await requireWorkspaceLawyer(req, admin, body.workspace_id);

    const isActive = body.action === "restore";
    const { data: member, error } = await admin
      .from("workspace_members")
      .update({
        is_active: isActive,
        deleted_at: isActive ? null : new Date().toISOString(),
      })
      .eq("workspace_id", body.workspace_id)
      .eq("user_id", body.client_id)
      .eq("role", "client")
      .select("id, workspace_id, user_id, is_active, deleted_at")
      .maybeSingle();

    if (error) {
      return errorResponse(`Failed to update client access: ${error.message}`, 500);
    }
    if (!member) {
      return errorResponse("Client membership not found in this workspace", 404);
    }

    // If blocking and client has no other active workspaces, deactivate push tokens
    if (!isActive) {
      const { count } = await admin
        .from("workspace_members")
        .select("id", { count: "exact", head: true })
        .eq("user_id", body.client_id)
        .eq("is_active", true);

      if ((count ?? 0) === 0) {
        await admin
          .from("device_push_tokens")
          .update({ is_active: false })
          .eq("user_id", body.client_id);
      }
    }

    return jsonResponse({ member });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
