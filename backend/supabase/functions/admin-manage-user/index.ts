import { createAdminClient } from "../_shared/supabase-admin.ts";
import { AuthError, requireSuperAdmin } from "../_shared/auth-guard.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { ensureAuthUser } from "../_shared/otp.ts";
import {
  issuePasswordResetToken,
  resolveResetBaseUrl,
  sendPasswordResetEmail,
} from "../_shared/password-reset.ts";

interface ManageUserPayload {
  user_id?: string;
  action:
    | "create_user"
    | "suspend"
    | "restore"
    | "delete"
    | "change_email"
    | "reset_password"
    | "edit_user"
    | "grant_admin"
    | "revoke_admin";
  email?: string;
  new_email?: string;
  full_name?: string;
  reset_base_url?: string;
}

const ADMIN_RESET_TTL_MINUTES = 60;

const VALID_ACTIONS = [
  "create_user",
  "suspend",
  "restore",
  "delete",
  "change_email",
  "reset_password",
  "edit_user",
  "grant_admin",
  "revoke_admin",
] as const;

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

    const body = (await req.json()) as Partial<ManageUserPayload>;
    const action = body.action;

    if (!action || !VALID_ACTIONS.includes(action)) {
      return errorResponse(
        `Valid action (${VALID_ACTIONS.join(" | ")}) is required`,
        400
      );
    }

    // ------------------------------------------------------------------------
    // 0. CREATE UNASSIGNED USER (no workspace, sends one-time password link)
    // ------------------------------------------------------------------------
    if (action === "create_user") {
      const normalizedEmail = body.email?.trim().toLowerCase() ?? "";
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return errorResponse("Введіть коректну адресу email.", 400);
      }

      const { data: existingProfile } = await admin
        .from("profiles")
        .select("id")
        .ilike("email", normalizedEmail)
        .maybeSingle();

      if (existingProfile) {
        return errorResponse("Користувач із таким email вже існує.", 409);
      }

      const fullName =
        body.full_name?.trim() || normalizedEmail.split("@")[0] || "Користувач";

      const { userId } = await ensureAuthUser(admin, normalizedEmail, fullName);

      const { error: profErr } = await admin.from("profiles").upsert(
        {
          id: userId,
          email: normalizedEmail,
          full_name: fullName,
          is_active: true,
          is_super_admin: false,
          is_system_admin: false,
          needs_password_setup: true,
        },
        { onConflict: "id" }
      );

      if (profErr) {
        return errorResponse(
          `Не вдалося створити профіль користувача: ${profErr.message}`,
          500
        );
      }

      const resetBaseUrl = resolveResetBaseUrl(true, body.reset_base_url);
      let emailSent = false;
      let emailError: string | null = null;
      let resetUrl: string | undefined = undefined;
      let expiresAt: string | undefined = undefined;

      if (resetBaseUrl) {
        const tokenRes = await issuePasswordResetToken(admin, {
          userId,
          createdBy: actor.user.id,
          ttlMinutes: ADMIN_RESET_TTL_MINUTES,
        });
        expiresAt = tokenRes.expiresAt;
        const builtUrl = `${resetBaseUrl}?token=${encodeURIComponent(tokenRes.rawToken)}`;
        const emailRes = await sendPasswordResetEmail({
          to: normalizedEmail,
          fullName,
          resetUrl: builtUrl,
          ttlMinutes: ADMIN_RESET_TTL_MINUTES,
          initiatedByAdmin: true,
        });
        emailSent = emailRes.sent;
        emailError = emailRes.error ?? null;
        if (!emailSent) {
          resetUrl = builtUrl;
        }
      } else {
        emailError = "Не налаштовано PASSWORD_RESET_BASE_URL.";
      }

      return jsonResponse(
        {
          ok: true,
          user: {
            id: userId,
            email: normalizedEmail,
            full_name: fullName,
          },
          email_sent: emailSent,
          email_error: emailError,
          expires_at: expiresAt,
          reset_url: resetUrl,
        },
        201
      );
    }

    // All remaining actions require target user_id
    const targetUserId = body.user_id?.trim();
    if (!targetUserId) {
      return errorResponse("user_id обов'язковий для цієї дії.", 400);
    }

    const { data: targetProfile, error: profileFetchErr } = await admin
      .from("profiles")
      .select(
        "id, email, full_name, is_super_admin, is_system_admin, is_active, deleted_at, needs_password_setup"
      )
      .eq("id", targetUserId)
      .maybeSingle();

    if (profileFetchErr) {
      return errorResponse(
        `Failed to load user profile: ${profileFetchErr.message}`,
        500
      );
    }
    if (!targetProfile) {
      return errorResponse("Користувача не знайдено.", 404);
    }

    // System administrators are hidden and protected from any actions by other accounts
    if (targetProfile.is_system_admin && targetUserId !== actor.user.id) {
      return errorResponse("Користувача не знайдено.", 404);
    }

    // ------------------------------------------------------------------------
    // 1. GRANT ADMINISTRATOR RIGHTS (only for unassigned active users)
    // ------------------------------------------------------------------------
    if (action === "grant_admin") {
      if (!targetProfile.is_active || targetProfile.deleted_at) {
        return errorResponse(
          "Неможливо надати права адміністратора деактивованому користувачу.",
          400
        );
      }
      if (targetProfile.is_super_admin || targetProfile.is_system_admin) {
        return errorResponse("Користувач вже має права адміністратора.", 409);
      }

      const { data: activeMemberships, error: memCheckErr } = await admin
        .from("workspace_members")
        .select("id")
        .eq("user_id", targetUserId)
        .eq("is_active", true)
        .limit(1);

      if (memCheckErr) {
        return errorResponse(
          `Не вдалося перевірити участь у просторах: ${memCheckErr.message}`,
          500
        );
      }
      if (activeMemberships && activeMemberships.length > 0) {
        return errorResponse(
          "Права адміністратора можна надати лише незакріпленому користувачу без ролі у робочих просторах.",
          409
        );
      }

      const { error: grantErr } = await admin
        .from("profiles")
        .update({ is_super_admin: true })
        .eq("id", targetUserId);

      if (grantErr) {
        return errorResponse(
          `Не вдалося надати права адміністратора: ${grantErr.message}`,
          500
        );
      }

      return jsonResponse({
        ok: true,
        user_id: targetUserId,
        is_super_admin: true,
      });
    }

    // ------------------------------------------------------------------------
    // 2. REVOKE ADMINISTRATOR RIGHTS (System Administrator ONLY)
    // ------------------------------------------------------------------------
    if (action === "revoke_admin") {
      if (!actor.profile.is_system_admin) {
        return errorResponse(
          "Лише системний адміністратор може знімати права адміністратора.",
          403
        );
      }
      if (targetUserId === actor.user.id || targetProfile.is_system_admin) {
        return errorResponse(
          "Неможливо зняти права з системного адміністратора.",
          400
        );
      }
      if (!targetProfile.is_super_admin) {
        return errorResponse("Користувач не має прав адміністратора.", 400);
      }

      const { error: revokeErr } = await admin
        .from("profiles")
        .update({ is_super_admin: false })
        .eq("id", targetUserId);

      if (revokeErr) {
        return errorResponse(
          `Не вдалося зняти права адміністратора: ${revokeErr.message}`,
          500
        );
      }

      return jsonResponse({
        ok: true,
        user_id: targetUserId,
        is_super_admin: false,
      });
    }

    // ------------------------------------------------------------------------
    // 3. SUSPEND USER
    // ------------------------------------------------------------------------
    if (action === "suspend") {
      if (targetUserId === actor.user.id) {
        return errorResponse("Неможливо призупинити власний акаунт адміністратора.", 400);
      }

      const nowIso = new Date().toISOString();

      const { error: updErr } = await admin
        .from("profiles")
        .update({ is_active: false })
        .eq("id", targetUserId);

      if (updErr) {
        return errorResponse(`Не вдалося призупинити доступ: ${updErr.message}`, 500);
      }

      await admin.from("device_push_tokens").delete().eq("user_id", targetUserId);
      await admin
        .from("password_reset_tokens")
        .update({ revoked_at: nowIso })
        .eq("user_id", targetUserId)
        .is("used_at", null)
        .is("revoked_at", null);

      const { error: banErr } = await admin.auth.admin.updateUserById(
        targetUserId,
        { ban_duration: "876000h" }
      );
      if (banErr) {
        return errorResponse(`Помилка блокування в Auth: ${banErr.message}`, 500);
      }

      return jsonResponse({ ok: true, user_id: targetUserId, is_active: false });
    }

    // ------------------------------------------------------------------------
    // 4. RESTORE USER
    // ------------------------------------------------------------------------
    if (action === "restore") {
      const { error: updErr } = await admin
        .from("profiles")
        .update({ is_active: true, deleted_at: null })
        .eq("id", targetUserId);

      if (updErr) {
        return errorResponse(`Не вдалося відновити доступ: ${updErr.message}`, 500);
      }

      const { error: unbanErr } = await admin.auth.admin.updateUserById(
        targetUserId,
        { ban_duration: "none" }
      );
      if (unbanErr) {
        return errorResponse(`Помилка розблокування в Auth: ${unbanErr.message}`, 500);
      }

      return jsonResponse({ ok: true, user_id: targetUserId, is_active: true });
    }

    // ------------------------------------------------------------------------
    // 5. DELETE USER
    // ------------------------------------------------------------------------
    if (action === "delete") {
      if (targetUserId === actor.user.id) {
        return errorResponse("Неможливо видалити власний акаунт адміністратора.", 400);
      }

      const { data: deleted, error: rpcErr } = await admin.rpc("admin_delete_user", {
        p_user_id: targetUserId,
      });

      if (rpcErr) {
        if (rpcErr.message.includes("USER_OWNS_WORKSPACE:")) {
          const wsTitle = rpcErr.message.split("USER_OWNS_WORKSPACE:")[1]?.trim() ?? "";
          return errorResponse(
            `Користувач є єдиним власником робочого простору «${wsTitle}». Спочатку видаліть цей робочий простір або додайте іншого адвоката.`,
            409
          );
        }
        return errorResponse(`Не вдалося видалити користувача: ${rpcErr.message}`, 500);
      }

      if (!deleted) {
        return errorResponse("Користувача не знайдено.", 404);
      }

      const { error: authDelErr } = await admin.auth.admin.deleteUser(targetUserId);
      if (authDelErr) {
        return errorResponse(
          `Профіль видалено, але помилка видалення з Auth: ${authDelErr.message}`,
          500
        );
      }

      return jsonResponse({ ok: true, deleted: true, user_id: targetUserId });
    }

    // ------------------------------------------------------------------------
    // 6. CHANGE EMAIL
    // ------------------------------------------------------------------------
    if (action === "change_email") {
      const normalizedEmail = body.new_email?.trim().toLowerCase() ?? "";
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return errorResponse("Введіть коректну нову електронну пошту.", 400);
      }
      if (normalizedEmail === targetProfile.email.toLowerCase()) {
        return errorResponse("Новий email співпадає з поточним.", 400);
      }

      const { data: existing } = await admin
        .from("profiles")
        .select("id")
        .ilike("email", normalizedEmail)
        .maybeSingle();

      if (existing && existing.id !== targetUserId) {
        return errorResponse("Користувач із таким email вже існує.", 409);
      }

      const { error: authErr } = await admin.auth.admin.updateUserById(
        targetUserId,
        {
          email: normalizedEmail,
          email_confirm: true,
        }
      );

      if (authErr) {
        return errorResponse(
          `Не вдалося змінити email в Auth: ${authErr.message}`,
          500
        );
      }

      const { error: profErr } = await admin
        .from("profiles")
        .update({ email: normalizedEmail })
        .eq("id", targetUserId);

      if (profErr) {
        return errorResponse(
          `Email змінено в Auth, але помилка оновлення профілю: ${profErr.message}`,
          500
        );
      }

      await admin
        .from("workspace_invites")
        .update({ client_email: normalizedEmail })
        .ilike("client_email", targetProfile.email)
        .eq("status", "pending");

      await admin
        .from("password_reset_tokens")
        .update({ revoked_at: new Date().toISOString() })
        .eq("user_id", targetUserId)
        .is("used_at", null)
        .is("revoked_at", null);

      return jsonResponse({
        ok: true,
        user_id: targetUserId,
        email: normalizedEmail,
      });
    }

    // ------------------------------------------------------------------------
    // 7. INITIATE PASSWORD RESET FOR USER
    // ------------------------------------------------------------------------
    if (action === "reset_password") {
      if (!targetProfile.is_active || targetProfile.deleted_at) {
        return errorResponse(
          "Неможливо скинути пароль для деактивованого користувача. Спочатку відновіть доступ.",
          400
        );
      }

      const resetBaseUrl = resolveResetBaseUrl(true, body.reset_base_url);
      if (!resetBaseUrl) {
        return errorResponse(
          "Не налаштовано PASSWORD_RESET_BASE_URL (і не передано коректний reset_base_url).",
          500
        );
      }

      const { rawToken, expiresAt } = await issuePasswordResetToken(admin, {
        userId: targetUserId,
        createdBy: actor.user.id,
        ttlMinutes: ADMIN_RESET_TTL_MINUTES,
      });

      const resetUrl = `${resetBaseUrl}?token=${encodeURIComponent(rawToken)}`;
      const emailRes = await sendPasswordResetEmail({
        to: targetProfile.email,
        fullName: targetProfile.full_name,
        resetUrl,
        ttlMinutes: ADMIN_RESET_TTL_MINUTES,
        initiatedByAdmin: true,
      });

      return jsonResponse({
        ok: true,
        user_id: targetUserId,
        email: targetProfile.email,
        email_sent: emailRes.sent,
        email_error: emailRes.error ?? null,
        expires_at: expiresAt,
        reset_url: emailRes.sent ? undefined : resetUrl,
      });
    }

    // ------------------------------------------------------------------------
    // 8. EDIT USER (FULL NAME & EMAIL)
    // ------------------------------------------------------------------------
    if (action === "edit_user") {
      const nextName =
        body.full_name !== undefined ? body.full_name.trim() : undefined;
      const nextEmail =
        body.new_email !== undefined
          ? body.new_email.trim().toLowerCase()
          : undefined;

      if (nextName === undefined && nextEmail === undefined) {
        return errorResponse("Вкажіть ім'я або email користувача.", 400);
      }
      if (nextName !== undefined && nextName.length === 0) {
        return errorResponse("Ім'я користувача не може бути порожнім.", 400);
      }

      const emailChanged =
        nextEmail !== undefined &&
        nextEmail !== targetProfile.email.toLowerCase();

      if (nextEmail !== undefined) {
        if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
          return errorResponse("Введіть коректну адресу email.", 400);
        }
        if (emailChanged) {
          const { data: existing } = await admin
            .from("profiles")
            .select("id")
            .ilike("email", nextEmail)
            .maybeSingle();

          if (existing && existing.id !== targetUserId) {
            return errorResponse("Користувач із таким email вже існує.", 409);
          }
        }
      }

      const authPatch: {
        email?: string;
        email_confirm?: boolean;
        user_metadata?: Record<string, unknown>;
      } = {};

      if (emailChanged && nextEmail) {
        authPatch.email = nextEmail;
        authPatch.email_confirm = true;
      }

      if (nextName !== undefined) {
        const { data: authUserData } = await admin.auth.admin.getUserById(
          targetUserId
        );
        const existingMeta =
          (authUserData?.user?.user_metadata as Record<string, unknown> | undefined) ??
          {};
        authPatch.user_metadata = {
          ...existingMeta,
          full_name: nextName,
        };
      }

      if (Object.keys(authPatch).length > 0) {
        const { error: authUpdErr } = await admin.auth.admin.updateUserById(
          targetUserId,
          authPatch
        );
        if (authUpdErr) {
          return errorResponse(
            `Не вдалося оновити дані в Auth: ${authUpdErr.message}`,
            500
          );
        }
      }

      const profilePatch: Record<string, unknown> = {};
      if (nextName !== undefined) {
        profilePatch.full_name = nextName;
      }
      if (emailChanged && nextEmail) {
        profilePatch.email = nextEmail;
      }

      if (Object.keys(profilePatch).length > 0) {
        const { error: profUpdErr } = await admin
          .from("profiles")
          .update(profilePatch)
          .eq("id", targetUserId);
        if (profUpdErr) {
          return errorResponse(
            `Не вдалося оновити профіль: ${profUpdErr.message}`,
            500
          );
        }
      }

      if (emailChanged && nextEmail) {
        await admin
          .from("workspace_invites")
          .update({ client_email: nextEmail })
          .ilike("client_email", targetProfile.email)
          .eq("status", "pending");

        await admin
          .from("password_reset_tokens")
          .update({ revoked_at: new Date().toISOString() })
          .eq("user_id", targetUserId)
          .is("used_at", null)
          .is("revoked_at", null);
      }

      return jsonResponse({
        ok: true,
        user_id: targetUserId,
        full_name: nextName ?? targetProfile.full_name,
        email: emailChanged && nextEmail ? nextEmail : targetProfile.email,
      });
    }

    return errorResponse("Unsupported action", 400);
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
