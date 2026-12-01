import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireWorkspaceLawyer } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

interface InviteClientPayload {
  workspace_id: string;
  client_name: string;
  client_email: string;
  client_phone?: string;
  expires_in_days?: number;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateInviteCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return `ML-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}`;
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
    const expiresDays = Math.min(Math.max(Number(body.expires_in_days ?? 7), 1), 30);

    if (!workspaceId || !clientName || !clientEmail) {
      return errorResponse(
        "workspace_id, client_name, and client_email are required",
        400
      );
    }

    const lawyer = await requireWorkspaceLawyer(req, admin, workspaceId);

    // 1. Check if this email is already an active member of this workspace
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", clientEmail)
      .maybeSingle();

    if (existingProfile?.id) {
      const { data: existingMember } = await admin
        .from("workspace_members")
        .select("id, is_active")
        .eq("workspace_id", workspaceId)
        .eq("user_id", existingProfile.id)
        .maybeSingle();

      if (existingMember?.is_active) {
        return errorResponse("Client is already an active member of this workspace", 409);
      }
    } else {
      // Pre-create auth.users entry so Email OTP works even with public signups disabled.
      // Membership is NOT granted until the client verifies email and calls accept-invite.
      const { error: createAuthErr } = await admin.auth.admin.createUser({
        email: clientEmail,
        email_confirm: true,
        user_metadata: { full_name: clientName },
      });

      // Ignore "already registered" error if auth.users exists without a profile yet
      if (
        createAuthErr &&
        !createAuthErr.message.toLowerCase().includes("already")
      ) {
        return errorResponse(`Failed to prepare client auth: ${createAuthErr.message}`, 400);
      }
    }

    // 2. Revoke previous pending invites for the same email in this workspace
    await admin
      .from("workspace_invites")
      .update({ status: "revoked" })
      .eq("workspace_id", workspaceId)
      .ilike("client_email", clientEmail)
      .eq("status", "pending");

    // 3. Create new invite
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
        status: "pending",
        expires_at: expiresAt,
      })
      .select("id, workspace_id, invite_code, client_email, client_name, status, expires_at")
      .single();

    if (insertErr || !invite) {
      return errorResponse(`Failed to create invite: ${insertErr?.message}`, 500);
    }

    return jsonResponse(
      {
        invite,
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
