import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireSuperAdmin } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

interface CreateWorkspacePayload {
  workspace_title: string;
  lawyer_full_name: string;
  lawyer_email: string;
  lawyer_phone?: string;
  default_iban?: string;
  certificate_number?: string;
  certificate_date?: string;
  certificate_issued_by?: string;
  temporary_password?: string;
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
    const lawyerFullName = body.lawyer_full_name?.trim();
    const lawyerEmail = body.lawyer_email?.trim().toLowerCase();

    if (!workspaceTitle || !lawyerFullName || !lawyerEmail) {
      return errorResponse(
        "workspace_title, lawyer_full_name, and lawyer_email are required",
        400
      );
    }

    // 1. Find existing profile by email or create new Auth user
    let lawyerUserId: string;
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", lawyerEmail)
      .maybeSingle();

    if (existingProfile?.id) {
      lawyerUserId = existingProfile.id;
    } else if (body.temporary_password) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: lawyerEmail,
        password: body.temporary_password,
        email_confirm: true,
        user_metadata: { full_name: lawyerFullName },
      });
      if (createErr || !created.user) {
        return errorResponse(createErr?.message ?? "Failed to create lawyer user", 400);
      }
      lawyerUserId = created.user.id;
    } else {
      const { data: invited, error: inviteErr } =
        await admin.auth.admin.inviteUserByEmail(lawyerEmail, {
          data: { full_name: lawyerFullName },
        });
      if (inviteErr || !invited.user) {
        return errorResponse(inviteErr?.message ?? "Failed to invite lawyer user", 400);
      }
      lawyerUserId = invited.user.id;
    }

    // 2. Upsert lawyer profile
    const { error: profileErr } = await admin.from("profiles").upsert(
      {
        id: lawyerUserId,
        email: lawyerEmail,
        full_name: lawyerFullName,
        phone: body.lawyer_phone?.trim() ?? null,
        certificate_number: body.certificate_number?.trim() ?? null,
        certificate_date: body.certificate_date?.trim() ?? null,
        certificate_issued_by: body.certificate_issued_by?.trim() ?? null,
        is_active: true,
      },
      { onConflict: "id" }
    );

    if (profileErr) {
      return errorResponse(`Failed to upsert lawyer profile: ${profileErr.message}`, 500);
    }

    // 3. Create isolated workspace
    const { data: workspace, error: wsErr } = await admin
      .from("workspaces")
      .insert({
        owner_id: lawyerUserId,
        title: workspaceTitle,
        contact_phone: body.lawyer_phone?.trim() ?? null,
        default_iban: body.default_iban?.trim() ?? null,
        is_active: true,
        created_by: actor.user.id,
      })
      .select("*")
      .single();

    if (wsErr || !workspace) {
      return errorResponse(`Failed to create workspace: ${wsErr?.message}`, 500);
    }

    // 4. Attach lawyer to workspace_members
    const { error: memberErr } = await admin.from("workspace_members").insert({
      workspace_id: workspace.id,
      user_id: lawyerUserId,
      role: "lawyer",
      is_active: true,
      invited_by: actor.user.id,
    });

    if (memberErr) {
      return errorResponse(`Failed to add lawyer membership: ${memberErr.message}`, 500);
    }

    return jsonResponse(
      {
        workspace,
        lawyer: {
          id: lawyerUserId,
          email: lawyerEmail,
          full_name: lawyerFullName,
        },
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
