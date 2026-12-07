import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireSuperAdmin } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

interface ManageWorkspacePayload {
  workspace_id: string;
  action: "suspend" | "restore" | "delete";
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
    await requireSuperAdmin(req, admin);

    const body = (await req.json()) as Partial<ManageWorkspacePayload>;
    if (
      !body.workspace_id ||
      (body.action !== "suspend" &&
        body.action !== "restore" &&
        body.action !== "delete")
    ) {
      return errorResponse(
        "workspace_id and action ('suspend' | 'restore' | 'delete') are required",
        400
      );
    }

    if (body.action === "delete") {
      const { data: deleted, error } = await admin.rpc("admin_delete_workspace", {
        p_workspace_id: body.workspace_id,
      });

      if (error) {
        return errorResponse(`Failed to delete workspace: ${error.message}`, 500);
      }
      if (!deleted) {
        return errorResponse("Workspace not found", 404);
      }

      return jsonResponse({ deleted: true, workspace_id: body.workspace_id });
    }

    const isActive = body.action === "restore";
    const { data: workspace, error } = await admin
      .from("workspaces")
      .update({ is_active: isActive })
      .eq("id", body.workspace_id)
      .select("id, title, owner_id, is_active, updated_at")
      .maybeSingle();

    if (error) {
      return errorResponse(`Failed to update workspace: ${error.message}`, 500);
    }
    if (!workspace) {
      return errorResponse("Workspace not found", 404);
    }

    return jsonResponse({ workspace });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
