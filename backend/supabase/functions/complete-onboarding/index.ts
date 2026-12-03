import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireAuthenticatedUser } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

/**
 * Called immediately after a newly invited lawyer or client sets their
 * permanent password on first OTP login.
 *
 * 1. Marks `profiles.needs_password_setup = false`.
 * 2. Transitions all pending `workspace_members` rows for this user to `approved`.
 * 3. Resolves all pending `workspace_invites` for this user's email to `approved`.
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

    // 1. Mark password setup complete on profile
    const { error: profileErr } = await admin
      .from("profiles")
      .update({ needs_password_setup: false })
      .eq("id", ctx.user.id);

    if (profileErr) {
      return errorResponse(`Failed to update profile: ${profileErr.message}`, 500);
    }

    // 2. Approve all pending memberships for this user
    const { data: approvedMemberships } = await admin
      .from("workspace_members")
      .update({ onboarding_status: "approved" })
      .eq("user_id", ctx.user.id)
      .eq("onboarding_status", "pending")
      .select("workspace_id, role");

    // 3. Approve pending invites for this user's email
    await admin
      .from("workspace_invites")
      .update({
        status: "approved",
        accepted_by: ctx.user.id,
        accepted_at: nowIso,
      })
      .ilike("client_email", ctx.profile.email)
      .eq("status", "pending");

    // 4. Log lawyer-only timeline event for client approvals
    for (const m of approvedMemberships ?? []) {
      if (m.role === "client") {
        await admin.from("timeline_events").insert({
          workspace_id: m.workspace_id,
          client_id: ctx.user.id,
          event_type: "system",
          title: "Клієнт активував акаунт",
          description: `${ctx.profile.full_name} (${ctx.profile.email}) завершив налаштування входу.`,
          lawyer_only: true,
        });
      }
    }

    return jsonResponse({
      approved: true,
      approved_at: nowIso,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
