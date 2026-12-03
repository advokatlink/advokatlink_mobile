import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireSuperAdmin } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { ensureAuthUser, generateInviteCode, sendOtpEmail } from "../_shared/otp.ts";

interface AddLawyerPayload {
  workspace_id: string;
  email: string;
  full_name?: string;
  phone?: string;
  resend_only?: boolean;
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
    const actor = await requireSuperAdmin(req, admin);

    const body = (await req.json()) as Partial<AddLawyerPayload>;
    const workspaceId = body.workspace_id?.trim();
    const email = body.email?.trim().toLowerCase();
    const fullName = body.full_name?.trim() || email?.split("@")[0] || "Адвокат";
    const phone = body.phone?.trim() ?? null;

    if (!workspaceId || !email || !email.includes("@")) {
      return errorResponse("workspace_id and valid email are required", 400);
    }

    if (body.resend_only) {
      const otpRes = await sendOtpEmail(email);
      return jsonResponse({
        email,
        otp_sent: otpRes.sent,
        otp_error: otpRes.error ?? null,
      });
    }

    const { userId, isNew } = await ensureAuthUser(admin, email, fullName);

    const { error: profileErr } = await admin.from("profiles").upsert(
      {
        id: userId,
        email,
        full_name: fullName,
        phone,
        is_active: true,
        needs_password_setup: isNew ? true : undefined,
      },
      { onConflict: "id" }
    );
    if (profileErr) {
      return errorResponse(`Failed to upsert profile: ${profileErr.message}`, 500);
    }

    await admin.from("workspace_members").upsert(
      {
        workspace_id: workspaceId,
        user_id: userId,
        role: "lawyer",
        is_active: true,
        deleted_at: null,
        invited_by: actor.user.id,
        onboarding_status: "pending",
      },
      { onConflict: "workspace_id,user_id" }
    );

    await admin
      .from("workspace_invites")
      .update({ status: "revoked" })
      .eq("workspace_id", workspaceId)
      .ilike("client_email", email)
      .eq("status", "pending");

    await admin.from("workspace_invites").insert({
      workspace_id: workspaceId,
      invited_by: actor.user.id,
      invite_code: generateInviteCode(),
      client_email: email,
      client_name: fullName,
      client_phone: phone,
      role: "lawyer",
      status: "pending",
      expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    });

    const otpRes = await sendOtpEmail(email);

    return jsonResponse(
      {
        lawyer: {
          id: userId,
          email,
          full_name: fullName,
          onboarding_status: "pending",
        },
        otp_sent: otpRes.sent,
        otp_error: otpRes.error ?? null,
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
