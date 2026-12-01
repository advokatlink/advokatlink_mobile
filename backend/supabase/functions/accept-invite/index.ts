import { createAdminClient } from "../_shared/supabase-admin.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

interface AcceptInvitePayload {
  invite_code: string;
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

    // Verify JWT directly (user may not have a profiles row yet on first login!)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return errorResponse("Missing Authorization header", 401);
    }
    const token = authHeader.slice(7).trim();
    const { data: userData, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !userData?.user || !userData.user.email) {
      return errorResponse("Invalid or expired session token", 401);
    }

    const user = userData.user;
    const userEmail = userData.user.email;
    const body = (await req.json()) as Partial<AcceptInvitePayload>;
    const inviteCode = body.invite_code?.trim().toUpperCase();

    if (!inviteCode) {
      return errorResponse("invite_code is required", 400);
    }

    // 1. Find pending invite and check workspace is active
    const { data: invite, error: inviteErr } = await admin
      .from("workspace_invites")
      .select("*, workspaces!inner(id, title, is_active)")
      .eq("invite_code", inviteCode)
      .maybeSingle();

    if (inviteErr || !invite) {
      return errorResponse("Invite code not found", 404);
    }
    if (invite.status !== "pending") {
      return errorResponse(`Invite is no longer active (status: ${invite.status})`, 409);
    }
    if (new Date(invite.expires_at).getTime() < Date.now()) {
      await admin
        .from("workspace_invites")
        .update({ status: "expired" })
        .eq("id", invite.id);
      return errorResponse("Invite code has expired", 410);
    }

    const ws = invite.workspaces as unknown as { id: string; title: string; is_active: boolean };
    if (!ws?.is_active) {
      return errorResponse("Target workspace is suspended", 403);
    }

    // 2. Ensure verified email matches the invited email
    if (invite.client_email.toLowerCase() !== userEmail.toLowerCase()) {
      return errorResponse(
        "This invite code is issued for a different email address",
        403
      );
    }

    // 3. Upsert profile
    const { error: profileErr } = await admin.from("profiles").upsert(
      {
        id: user.id,
        email: userEmail.toLowerCase(),
        full_name: invite.client_name,
        phone: invite.client_phone ?? null,
        is_active: true,
      },
      { onConflict: "id" }
    );

    if (profileErr) {
      return errorResponse(`Failed to create profile: ${profileErr.message}`, 500);
    }

    // 4. Bind client to the lawyer's workspace
    const { error: memberErr } = await admin.from("workspace_members").upsert(
      {
        workspace_id: invite.workspace_id,
        user_id: user.id,
        role: "client",
        is_active: true,
        deleted_at: null,
        invited_by: invite.invited_by,
      },
      { onConflict: "workspace_id,user_id" }
    );

    if (memberErr) {
      return errorResponse(`Failed to join workspace: ${memberErr.message}`, 500);
    }

    // 5. Mark invite as accepted
    await admin
      .from("workspace_invites")
      .update({
        status: "accepted",
        accepted_by: user.id,
        accepted_at: new Date().toISOString(),
      })
      .eq("id", invite.id);

    // 6. Log lawyer-only timeline event
    await admin.from("timeline_events").insert({
      workspace_id: invite.workspace_id,
      client_id: user.id,
      event_type: "system",
      title: "Клієнт прийняв запрошення",
      description: `${invite.client_name} (${invite.client_email}) підключився до кабінету.`,
      lawyer_only: true,
    });

    return jsonResponse({
      workspace_id: invite.workspace_id,
      workspace_title: ws.title,
      role: "client",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
