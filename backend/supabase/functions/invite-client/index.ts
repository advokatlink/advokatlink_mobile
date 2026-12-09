import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireWorkspaceLawyer } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { ensureAuthUser, generateInviteCode, sendOtpEmail } from "../_shared/otp.ts";

interface InviteClientPayload {
  workspace_id: string;
  client_name: string;
  client_email: string;
  client_phone?: string;
  client_private_label?: string;
  expires_in_days?: number;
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
    const body = (await req.json()) as Partial<InviteClientPayload>;

    const workspaceId = body.workspace_id?.trim();
    const clientName = body.client_name?.trim();
    const clientEmail = body.client_email?.trim().toLowerCase();
    const clientPhone = body.client_phone?.trim() ?? null;
    const clientPrivateLabel = body.client_private_label?.trim() || null;
    const expiresDays = Math.min(Math.max(Number(body.expires_in_days ?? 7), 1), 30);

    if (!workspaceId || !clientName || !clientEmail || !clientEmail.includes("@")) {
      return errorResponse(
        "workspace_id, client_name, and valid client_email are required",
        400
      );
    }

    const lawyer = await requireWorkspaceLawyer(req, admin, workspaceId);

    // 1. Ensure auth user + profile (flagging needs_password_setup for new clients)
    const { userId, isNew } = await ensureAuthUser(admin, clientEmail, clientName);

    const { error: profileErr } = await admin.from("profiles").upsert(
      {
        id: userId,
        email: clientEmail,
        full_name: clientName,
        phone: clientPhone,
        is_active: true,
        needs_password_setup: isNew ? true : undefined,
      },
      { onConflict: "id" }
    );
    if (profileErr) {
      return errorResponse(`Failed to create client profile: ${profileErr.message}`, 500);
    }

    // 2. Attach client directly to workspace_members with pending onboarding status
    const { error: memberErr } = await admin.from("workspace_members").upsert(
      {
        workspace_id: workspaceId,
        user_id: userId,
        role: "client",
        is_active: true,
        deleted_at: null,
        invited_by: lawyer.user.id,
        onboarding_status: "pending",
      },
      { onConflict: "workspace_id,user_id" }
    );
    if (memberErr) {
      return errorResponse(`Failed to add client to workspace: ${memberErr.message}`, 500);
    }

    // 2b. Save optional lawyer-only private label for this client
    if (clientPrivateLabel) {
      const { error: labelErr } = await admin
        .from("client_private_labels")
        .upsert(
          {
            workspace_id: workspaceId,
            client_id: userId,
            private_label: clientPrivateLabel.slice(0, 200),
          },
          { onConflict: "workspace_id,client_id" }
        );
      if (labelErr) {
        return errorResponse(
          `Failed to save client private label: ${labelErr.message}`,
          500
        );
      }
    }

    // 3. Revoke previous pending invites and record new invite
    await admin
      .from("workspace_invites")
      .update({ status: "revoked" })
      .eq("workspace_id", workspaceId)
      .ilike("client_email", clientEmail)
      .eq("status", "pending");

    const inviteCode = generateInviteCode();
    const expiresAt = new Date(Date.now() + expiresDays * 86_400_000).toISOString();

    const { data: invite, error: insertErr } = await admin
      .from("workspace_invites")
      .insert({
        workspace_id: workspaceId,
        invited_by: lawyer.user.id,
        invite_code: inviteCode,
        client_email: clientEmail,
        client_name: clientName,
        client_phone: clientPhone,
        role: "client",
        status: "pending",
        expires_at: expiresAt,
      })
      .select("id, workspace_id, invite_code, client_email, client_name, status, expires_at")
      .single();

    if (insertErr || !invite) {
      return errorResponse(`Failed to create invite: ${insertErr?.message}`, 500);
    }

    // 4. Automatically send 6-digit OTP email to the client
    const otpRes = await sendOtpEmail(clientEmail);

    return jsonResponse(
      {
        invite,
        client_id: userId,
        otp_sent: otpRes.sent,
        otp_error: otpRes.error ?? null,
        deep_link: `mylawyer://invite?code=${invite.invite_code}`,
      },
      201
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
