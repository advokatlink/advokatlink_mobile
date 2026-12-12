import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireSuperAdmin } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { ensureAuthUser, generateInviteCode, sendOtpEmail } from "../_shared/otp.ts";

interface ManageWorkspacePayload {
  workspace_id: string;
  action:
    | "suspend"
    | "restore"
    | "delete"
    | "update"
    | "add_member"
    | "remove_member";
  title?: string;
  user_id?: string;
  email?: string;
  full_name?: string;
  role?: "lawyer" | "client";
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

    const body = (await req.json()) as Partial<ManageWorkspacePayload>;
    const workspaceId = body.workspace_id?.trim();
    const action = body.action;

    if (
      !workspaceId ||
      !action ||
      ![
        "suspend",
        "restore",
        "delete",
        "update",
        "add_member",
        "remove_member",
      ].includes(action)
    ) {
      return errorResponse(
        "workspace_id and valid action ('suspend' | 'restore' | 'delete' | 'update' | 'add_member' | 'remove_member') are required",
        400
      );
    }

    // ------------------------------------------------------------------------
    // 1. DELETE WORKSPACE
    // ------------------------------------------------------------------------
    if (action === "delete") {
      const { data: deleted, error } = await admin.rpc("admin_delete_workspace", {
        p_workspace_id: workspaceId,
      });

      if (error) {
        return errorResponse(
          `Не вдалося видалити робочий простір: ${error.message}`,
          500
        );
      }
      if (!deleted) {
        return errorResponse("Робочий простір не знайдено.", 404);
      }

      return jsonResponse({ deleted: true, workspace_id: workspaceId });
    }

    // ------------------------------------------------------------------------
    // 2. RENAME / UPDATE WORKSPACE
    // ------------------------------------------------------------------------
    if (action === "update") {
      const nextTitle = body.title?.trim() ?? "";
      if (!nextTitle) {
        return errorResponse("Вкажіть назву робочого простору.", 400);
      }

      const { data: workspace, error } = await admin
        .from("workspaces")
        .update({ title: nextTitle })
        .eq("id", workspaceId)
        .select("id, title, owner_id, is_active, updated_at")
        .maybeSingle();

      if (error) {
        return errorResponse(
          `Не вдалося оновити робочий простір: ${error.message}`,
          500
        );
      }
      if (!workspace) {
        return errorResponse("Робочий простір не знайдено.", 404);
      }

      return jsonResponse({ ok: true, workspace });
    }

    // ------------------------------------------------------------------------
    // 3. ADD MEMBER TO WORKSPACE (existing user_id OR new email, lawyer/client)
    // ------------------------------------------------------------------------
    if (action === "add_member") {
      const role = body.role;
      if (role !== "lawyer" && role !== "client") {
        return errorResponse("Оберіть коректну роль ('lawyer' або 'client').", 400);
      }

      const { data: workspace, error: wsErr } = await admin
        .from("workspaces")
        .select("id, title")
        .eq("id", workspaceId)
        .maybeSingle();

      if (wsErr) {
        return errorResponse(`Помилка перевірки простору: ${wsErr.message}`, 500);
      }
      if (!workspace) {
        return errorResponse("Робочий простір не знайдено.", 404);
      }

      const existingUserId = body.user_id?.trim();
      const rawEmail = body.email?.trim().toLowerCase();

      if (!existingUserId && !rawEmail) {
        return errorResponse(
          "Вкажіть існуючого користувача або email нового користувача.",
          400
        );
      }

      if (existingUserId) {
        const { data: targetProfile, error: profErr } = await admin
          .from("profiles")
          .select(
            "id, email, full_name, is_active, is_super_admin, is_system_admin, needs_password_setup"
          )
          .eq("id", existingUserId)
          .maybeSingle();

        if (profErr) {
          return errorResponse(
            `Не вдалося завантажити профіль користувача: ${profErr.message}`,
            500
          );
        }
        if (!targetProfile || targetProfile.is_system_admin) {
          return errorResponse("Користувача не знайдено.", 404);
        }
        if (!targetProfile.is_active) {
          return errorResponse(
            "Користувач деактивований. Спочатку відновіть його доступ.",
            400
          );
        }
        if (targetProfile.is_super_admin) {
          return errorResponse(
            "Неможливо додати адміністратора до робочого простору.",
            400
          );
        }

        const onboardingStatus = targetProfile.needs_password_setup
          ? "pending"
          : "approved";

        const { error: memErr } = await admin.from("workspace_members").upsert(
          {
            workspace_id: workspaceId,
            user_id: targetProfile.id,
            role,
            is_active: true,
            deleted_at: null,
            invited_by: actor.user.id,
            onboarding_status: onboardingStatus,
          },
          { onConflict: "workspace_id,user_id" }
        );

        if (memErr) {
          return errorResponse(
            `Не вдалося додати користувача до робочого простору: ${memErr.message}`,
            500
          );
        }

        return jsonResponse({
          ok: true,
          member: {
            workspace_id: workspaceId,
            user_id: targetProfile.id,
            email: targetProfile.email,
            full_name: targetProfile.full_name,
            role,
            onboarding_status: onboardingStatus,
          },
          otp_sent: false,
        });
      }

      // Add by email (creates auth user + profile if new, or attaches existing)
      if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        return errorResponse("Введіть коректну адресу email.", 400);
      }

      const fallbackName =
        body.full_name?.trim() ||
        rawEmail.split("@")[0] ||
        (role === "lawyer" ? "Адвокат" : "Клієнт");

      // Check if existing profile is an admin / system admin before attaching
      const { data: existingByEmail } = await admin
        .from("profiles")
        .select("id, full_name, is_super_admin, is_system_admin, is_active, needs_password_setup")
        .ilike("email", rawEmail)
        .maybeSingle();

      if (existingByEmail?.is_system_admin) {
        return errorResponse("Користувача з таким email неможливо додати.", 409);
      }
      if (existingByEmail?.is_super_admin) {
        return errorResponse(
          "Користувач із цим email є адміністратором і не може бути доданий до робочого простору.",
          409
        );
      }

      const { userId, isNew } = await ensureAuthUser(admin, rawEmail, fallbackName);
      const effectiveName =
        body.full_name?.trim() || existingByEmail?.full_name || fallbackName;

      const { error: upsertProfErr } = await admin.from("profiles").upsert(
        {
          id: userId,
          email: rawEmail,
          full_name: effectiveName,
          is_active: true,
          needs_password_setup: isNew
            ? true
            : existingByEmail?.needs_password_setup ?? false,
        },
        { onConflict: "id" }
      );

      if (upsertProfErr) {
        return errorResponse(
          `Не вдалося зберегти профіль користувача: ${upsertProfErr.message}`,
          500
        );
      }

      const needsOnboarding =
        isNew || Boolean(existingByEmail?.needs_password_setup);
      const onboardingStatus = needsOnboarding ? "pending" : "approved";

      const { error: memErr } = await admin.from("workspace_members").upsert(
        {
          workspace_id: workspaceId,
          user_id: userId,
          role,
          is_active: true,
          deleted_at: null,
          invited_by: actor.user.id,
          onboarding_status: onboardingStatus,
        },
        { onConflict: "workspace_id,user_id" }
      );

      if (memErr) {
        return errorResponse(
          `Не вдалося додати користувача до робочого простору: ${memErr.message}`,
          500
        );
      }

      let otpSent = false;
      let otpError: string | null = null;

      if (needsOnboarding) {
        await admin
          .from("workspace_invites")
          .update({ status: "revoked" })
          .eq("workspace_id", workspaceId)
          .ilike("client_email", rawEmail)
          .eq("status", "pending");

        await admin.from("workspace_invites").insert({
          workspace_id: workspaceId,
          invited_by: actor.user.id,
          invite_code: generateInviteCode(),
          client_email: rawEmail,
          client_name: effectiveName,
          role,
          status: "pending",
          expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        });

        const otpRes = await sendOtpEmail(rawEmail);
        otpSent = otpRes.sent;
        otpError = otpRes.error ?? null;
      }

      return jsonResponse(
        {
          ok: true,
          member: {
            workspace_id: workspaceId,
            user_id: userId,
            email: rawEmail,
            full_name: effectiveName,
            role,
            onboarding_status: onboardingStatus,
          },
          is_new: isNew,
          otp_sent: otpSent,
          otp_error: otpError,
        },
        201
      );
    }

    // ------------------------------------------------------------------------
    // 4. REMOVE MEMBER FROM WORKSPACE (soft-remove: preserves case history)
    // ------------------------------------------------------------------------
    if (action === "remove_member") {
      const targetUserId = body.user_id?.trim();
      if (!targetUserId) {
        return errorResponse("user_id обов'язковий для вилучення учасника.", 400);
      }

      const { data: workspace, error: wsErr } = await admin
        .from("workspaces")
        .select("id, title, owner_id")
        .eq("id", workspaceId)
        .maybeSingle();

      if (wsErr) {
        return errorResponse(`Помилка завантаження простору: ${wsErr.message}`, 500);
      }
      if (!workspace) {
        return errorResponse("Робочий простір не знайдено.", 404);
      }

      const { data: membership, error: memFetchErr } = await admin
        .from("workspace_members")
        .select("id, role, is_active")
        .eq("workspace_id", workspaceId)
        .eq("user_id", targetUserId)
        .maybeSingle();

      if (memFetchErr) {
        return errorResponse(
          `Помилка перевірки членства: ${memFetchErr.message}`,
          500
        );
      }
      if (!membership || !membership.is_active) {
        return errorResponse(
          "Користувач не є активним учасником цього робочого простору.",
          404
        );
      }

      // If removing workspace owner, transfer ownership to another active lawyer if available
      if (workspace.owner_id === targetUserId) {
        const { data: replacement } = await admin
          .from("workspace_members")
          .select("user_id")
          .eq("workspace_id", workspaceId)
          .eq("role", "lawyer")
          .eq("is_active", true)
          .neq("user_id", targetUserId)
          .order("joined_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (!replacement?.user_id) {
          return errorResponse(
            "Неможливо вилучити єдиного власника робочого простору. Спочатку додайте іншого адвоката або видаліть робочий простір.",
            409
          );
        }

        const { error: ownerUpdErr } = await admin
          .from("workspaces")
          .update({ owner_id: replacement.user_id })
          .eq("id", workspaceId);

        if (ownerUpdErr) {
          return errorResponse(
            `Не вдалося передати права власника: ${ownerUpdErr.message}`,
            500
          );
        }
      }

      const nowIso = new Date().toISOString();
      const { error: deactivateErr } = await admin
        .from("workspace_members")
        .update({ is_active: false, deleted_at: nowIso })
        .eq("workspace_id", workspaceId)
        .eq("user_id", targetUserId);

      if (deactivateErr) {
        return errorResponse(
          `Не вдалося вилучити користувача з простору: ${deactivateErr.message}`,
          500
        );
      }

      // Revoke any pending invites for this user in this workspace
      const { data: targetProf } = await admin
        .from("profiles")
        .select("email")
        .eq("id", targetUserId)
        .maybeSingle();

      if (targetProf?.email) {
        await admin
          .from("workspace_invites")
          .update({ status: "revoked" })
          .eq("workspace_id", workspaceId)
          .ilike("client_email", targetProf.email)
          .eq("status", "pending");
      }

      return jsonResponse({
        ok: true,
        workspace_id: workspaceId,
        user_id: targetUserId,
        removed: true,
      });
    }

    // ------------------------------------------------------------------------
    // 5. SUSPEND / RESTORE WORKSPACE
    // ------------------------------------------------------------------------
    const isActive = action === "restore";
    const { data: workspace, error } = await admin
      .from("workspaces")
      .update({ is_active: isActive })
      .eq("id", workspaceId)
      .select("id, title, owner_id, is_active, updated_at")
      .maybeSingle();

    if (error) {
      return errorResponse(
        `Не вдалося оновити статус робочого простору: ${error.message}`,
        500
      );
    }
    if (!workspace) {
      return errorResponse("Робочий простір не знайдено.", 404);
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
