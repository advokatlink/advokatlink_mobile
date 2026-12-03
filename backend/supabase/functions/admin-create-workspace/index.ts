import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireSuperAdmin } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { ensureAuthUser, generateInviteCode, sendOtpEmail } from "../_shared/otp.ts";

interface LawyerInput {
  email: string;
  full_name?: string;
  phone?: string;
}

interface CreateWorkspacePayload {
  workspace_title: string;
  default_iban?: string;
  contact_phone?: string;
  lawyers?: LawyerInput[];
  // Backward-compatible single-lawyer fields
  lawyer_email?: string;
  lawyer_full_name?: string;
  lawyer_phone?: string;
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

    const body = (await req.json()) as Partial<CreateWorkspacePayload>;
    const workspaceTitle = body.workspace_title?.trim();

    const rawLawyers: LawyerInput[] =
      Array.isArray(body.lawyers) && body.lawyers.length > 0
        ? body.lawyers
        : body.lawyer_email
          ? [
              {
                email: body.lawyer_email,
                full_name: body.lawyer_full_name,
                phone: body.lawyer_phone,
              },
            ]
          : [];

    const normalizedLawyers = rawLawyers
      .map((l) => ({
        email: l.email?.trim().toLowerCase() ?? "",
        full_name: l.full_name?.trim() || l.email?.trim().split("@")[0] || "Адвокат",
        phone: l.phone?.trim() ?? null,
      }))
      .filter((l) => l.email.includes("@"));

    if (!workspaceTitle || normalizedLawyers.length === 0) {
      return errorResponse(
        "workspace_title and at least one valid lawyer email are required",
        400
      );
    }

    // 1. Ensure auth users + profiles for all lawyers first (first lawyer becomes owner_id)
    const provisioned: Array<{
      id: string;
      email: string;
      full_name: string;
      phone: string | null;
      isNew: boolean;
    }> = [];

    for (const l of normalizedLawyers) {
      const { userId, isNew } = await ensureAuthUser(admin, l.email, l.full_name);

      const { error: profileErr } = await admin.from("profiles").upsert(
        {
          id: userId,
          email: l.email,
          full_name: l.full_name,
          phone: l.phone,
          is_active: true,
          needs_password_setup: isNew ? true : undefined,
        },
        { onConflict: "id" }
      );
      if (profileErr) {
        return errorResponse(
          `Failed to upsert profile for ${l.email}: ${profileErr.message}`,
          500
        );
      }

      provisioned.push({
        id: userId,
        email: l.email,
        full_name: l.full_name,
        phone: l.phone,
        isNew,
      });
    }

    // 2. Create isolated workspace
    const primaryOwner = provisioned[0];
    const { data: workspace, error: wsErr } = await admin
      .from("workspaces")
      .insert({
        owner_id: primaryOwner.id,
        title: workspaceTitle,
        contact_phone: body.contact_phone?.trim() ?? primaryOwner.phone ?? null,
        default_iban: body.default_iban?.trim() ?? null,
        is_active: true,
        created_by: actor.user.id,
      })
      .select("*")
      .single();

    if (wsErr || !workspace) {
      return errorResponse(`Failed to create workspace: ${wsErr?.message}`, 500);
    }

    // 3. Attach every lawyer to workspace_members (pending), create invite, send OTP email
    const results = [];
    for (const l of provisioned) {
      await admin.from("workspace_members").upsert(
        {
          workspace_id: workspace.id,
          user_id: l.id,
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
        .eq("workspace_id", workspace.id)
        .ilike("client_email", l.email)
        .eq("status", "pending");

      const inviteCode = generateInviteCode();
      await admin.from("workspace_invites").insert({
        workspace_id: workspace.id,
        invited_by: actor.user.id,
        invite_code: inviteCode,
        client_email: l.email,
        client_name: l.full_name,
        client_phone: l.phone,
        role: "lawyer",
        status: "pending",
        expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      });

      const otpRes = await sendOtpEmail(l.email);
      results.push({
        id: l.id,
        email: l.email,
        full_name: l.full_name,
        onboarding_status: "pending",
        otp_sent: otpRes.sent,
        otp_error: otpRes.error ?? null,
      });
    }

    return jsonResponse(
      {
        workspace,
        lawyers: results,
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
