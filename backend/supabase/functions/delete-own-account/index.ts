import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireAuthenticatedUser } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

/**
 * Apple App Store Guideline 5.1.1(v) — Account Deletion.
 * Performs Soft Delete on the user's profile and workspace memberships,
 * removes device push tokens, and disables login in Supabase Auth while
 * preserving the lawyer's legal archive according to the Soft Delete policy.
 */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const admin = createAdminClient();
    const ctx = await requireAuthenticatedUser(req, admin);
    const nowIso = new Date().toISOString();

    // 1. Soft delete profile
    const { error: profileErr } = await admin
      .from("profiles")
      .update({ is_active: false, deleted_at: nowIso })
      .eq("id", ctx.user.id);

    if (profileErr) {
      return errorResponse(`Failed to deactivate profile: ${profileErr.message}`, 500);
    }

    // 2. Deactivate all workspace memberships
    await admin
      .from("workspace_members")
      .update({ is_active: false, deleted_at: nowIso })
      .eq("user_id", ctx.user.id);

    // 3. Remove push tokens
    await admin.from("device_push_tokens").delete().eq("user_id", ctx.user.id);

    // 4. Ban user in Supabase Auth to prevent new tokens/sessions
    await admin.auth.admin.updateUserById(ctx.user.id, {
      ban_duration: "876000h",
    });

    return jsonResponse({ deleted: true, deleted_at: nowIso });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
