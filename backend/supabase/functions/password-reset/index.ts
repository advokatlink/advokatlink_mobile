import { createAdminClient } from "../_shared/supabase-admin.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import {
  hashResetToken,
  issuePasswordResetToken,
  maskEmail,
  resolveResetBaseUrl,
  sendPasswordResetEmail,
} from "../_shared/password-reset.ts";

interface PasswordResetPayload {
  action: "request" | "verify" | "confirm";
  email?: string;
  token?: string;
  new_password?: string;
}

const GENERIC_REQUEST_MESSAGE =
  "Якщо акаунт із цією електронною поштою існує та активний, ми надіслали лист із посиланням для відновлення пароля.";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const SELF_RESET_TTL_MINUTES = 30;
const COOLDOWN_SECONDS = 60;
const MAX_REQUESTS_PER_HOUR = 5;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const body = (await req.json()) as Partial<PasswordResetPayload>;
    const admin = createAdminClient();

    // ------------------------------------------------------------------------
    // 1. REQUEST PASSWORD RESET (Public, anti-enumeration, rate-limited)
    // ------------------------------------------------------------------------
    if (body.action === "request") {
      const normalizedEmail = body.email?.trim().toLowerCase() ?? "";
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return errorResponse("Введіть коректну адресу електронної пошти.", 400);
      }

      const resetBaseUrl = resolveResetBaseUrl(false);
      if (!resetBaseUrl) {
        return errorResponse(
          "Сервіс відновлення пароля ще не налаштовано (відсутній PASSWORD_RESET_BASE_URL).",
          503
        );
      }

      const { data: profile } = await admin
        .from("profiles")
        .select("id, email, full_name, is_active, deleted_at")
        .ilike("email", normalizedEmail)
        .maybeSingle();

      // Anti-enumeration: always return 200 with identical message if user doesn't exist or is inactive
      if (!profile || !profile.is_active || profile.deleted_at) {
        return jsonResponse({ ok: true, message: GENERIC_REQUEST_MESSAGE });
      }

      // Per-user rate limiting (1 per 60s, max 5 per hour)
      const oneHourAgo = new Date(Date.now() - 60 * 60_000).toISOString();
      const { data: recentTokens } = await admin
        .from("password_reset_tokens")
        .select("created_at")
        .eq("user_id", profile.id)
        .gte("created_at", oneHourAgo)
        .order("created_at", { ascending: false });

      const recentList = recentTokens ?? [];
      if (recentList.length >= MAX_REQUESTS_PER_HOUR) {
        return jsonResponse({ ok: true, message: GENERIC_REQUEST_MESSAGE });
      }
      if (recentList.length > 0) {
        const lastCreatedMs = new Date(recentList[0].created_at).getTime();
        if (Date.now() - lastCreatedMs < COOLDOWN_SECONDS * 1000) {
          return jsonResponse({ ok: true, message: GENERIC_REQUEST_MESSAGE });
        }
      }

      const { rawToken } = await issuePasswordResetToken(admin, {
        userId: profile.id,
        createdBy: null,
        ttlMinutes: SELF_RESET_TTL_MINUTES,
      });

      const resetUrl = `${resetBaseUrl}?token=${encodeURIComponent(rawToken)}`;
      const emailRes = await sendPasswordResetEmail({
        to: profile.email,
        fullName: profile.full_name,
        resetUrl,
        ttlMinutes: SELF_RESET_TTL_MINUTES,
        initiatedByAdmin: false,
      });

      if (!emailRes.sent) {
        console.error("Failed to send password reset email:", emailRes.error);
      }

      return jsonResponse({ ok: true, message: GENERIC_REQUEST_MESSAGE });
    }

    // ------------------------------------------------------------------------
    // 2. VERIFY TOKEN (Checks hash in DB without consuming it)
    // ------------------------------------------------------------------------
    if (body.action === "verify") {
      const rawToken = body.token?.trim() ?? "";
      if (rawToken.length < 20 || rawToken.length > 128) {
        return jsonResponse({
          valid: false,
          error: "Посилання недійсне або пошкоджене.",
        });
      }

      const tokenHash = await hashResetToken(rawToken);
      const { data: tokenRow } = await admin
        .from("password_reset_tokens")
        .select("id, user_id, expires_at, used_at, revoked_at")
        .eq("token_hash", tokenHash)
        .maybeSingle();

      if (
        !tokenRow ||
        tokenRow.used_at !== null ||
        tokenRow.revoked_at !== null ||
        new Date(tokenRow.expires_at).getTime() <= Date.now()
      ) {
        return jsonResponse({
          valid: false,
          error: "Посилання недійсне, вже використане або термін його дії закінчився.",
        });
      }

      const { data: profile } = await admin
        .from("profiles")
        .select("id, email, is_active, deleted_at")
        .eq("id", tokenRow.user_id)
        .maybeSingle();

      if (!profile || !profile.is_active || profile.deleted_at) {
        return jsonResponse({
          valid: false,
          error: "Доступ до цього акаунту призупинено.",
        });
      }

      return jsonResponse({
        valid: true,
        email_masked: maskEmail(profile.email),
        expires_at: tokenRow.expires_at,
      });
    }

    // ------------------------------------------------------------------------
    // 3. CONFIRM NEW PASSWORD (Atomic token consumption + password update)
    // ------------------------------------------------------------------------
    if (body.action === "confirm") {
      const rawToken = body.token?.trim() ?? "";
      const newPassword = body.new_password ?? "";

      if (rawToken.length < 20 || rawToken.length > 128) {
        return errorResponse("Посилання недійсне або пошкоджене.", 400);
      }
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return errorResponse(
          `Пароль має містити щонайменше ${MIN_PASSWORD_LENGTH} символів.`,
          400
        );
      }
      if (newPassword.length > MAX_PASSWORD_LENGTH) {
        return errorResponse(
          `Пароль не може перевищувати ${MAX_PASSWORD_LENGTH} символів.`,
          400
        );
      }

      const tokenHash = await hashResetToken(rawToken);
      const nowIso = new Date().toISOString();

      // Atomic conditional update prevents TOCTOU race conditions (double-use)
      const { data: consumed, error: consumeErr } = await admin
        .from("password_reset_tokens")
        .update({ used_at: nowIso })
        .eq("token_hash", tokenHash)
        .is("used_at", null)
        .is("revoked_at", null)
        .gt("expires_at", nowIso)
        .select("id, user_id")
        .maybeSingle();

      if (consumeErr) {
        return errorResponse("Помилка перевірки ключа відновлення.", 500);
      }
      if (!consumed) {
        return errorResponse(
          "Посилання недійсне, вже використане або термін його дії закінчився.",
          400
        );
      }

      // Verify account is still active
      const { data: profile } = await admin
        .from("profiles")
        .select("id, email, is_active, deleted_at, needs_password_setup")
        .eq("id", consumed.user_id)
        .maybeSingle();

      if (!profile || !profile.is_active || profile.deleted_at) {
        return errorResponse("Доступ до цього акаунту призупинено.", 403);
      }

      // Update password in Supabase Auth
      const { error: updateErr } = await admin.auth.admin.updateUserById(
        consumed.user_id,
        { password: newPassword }
      );

      if (updateErr) {
        return errorResponse(
          `Не вдалося оновити пароль: ${updateErr.message}`,
          500
        );
      }

      // Revoke any other lingering tokens for this user
      await admin
        .from("password_reset_tokens")
        .update({ revoked_at: nowIso })
        .eq("user_id", consumed.user_id)
        .is("used_at", null)
        .is("revoked_at", null);

      // If user was in initial onboarding waiting to set a password, mark complete
      if (profile.needs_password_setup) {
        await admin
          .from("profiles")
          .update({ needs_password_setup: false })
          .eq("id", consumed.user_id);

        await admin
          .from("workspace_members")
          .update({ onboarding_status: "approved" })
          .eq("user_id", consumed.user_id)
          .eq("onboarding_status", "pending");

        await admin
          .from("workspace_invites")
          .update({
            status: "approved",
            accepted_by: consumed.user_id,
            accepted_at: nowIso,
          })
          .ilike("client_email", profile.email)
          .eq("status", "pending");
      }

      return jsonResponse({ ok: true });
    }

    return errorResponse("Unknown action. Expected 'request', 'verify', or 'confirm'.", 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return errorResponse(message, 500);
  }
});
