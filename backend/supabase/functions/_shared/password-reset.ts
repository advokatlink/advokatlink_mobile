import { SupabaseClient } from "npm:@supabase/supabase-js@2";

const DEFAULT_FROM_EMAIL = "Мій адвокат <onboarding@resend.dev>";

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Generates a 256-bit cryptographically secure URL-safe reset token.
 */
export function generateRawResetToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

/**
 * Computes SHA-256 hex digest of a raw reset token.
 * Only the hash is ever persisted in PostgreSQL.
 */
export async function hashResetToken(rawToken: string): Promise<string> {
  const encoded = new TextEncoder().encode(rawToken);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

/**
 * Resolves the reset-password web page URL safely.
 * - For public requests, ONLY server-configured PASSWORD_RESET_BASE_URL is used
 *   (prevents Host Header / Password Reset Poisoning).
 * - For Super Admin requests, an optional fallbackUrl from admin-web is allowed
 *   ONLY if PASSWORD_RESET_BASE_URL is unset and fallbackUrl is https:// or localhost.
 */
export function resolveResetBaseUrl(
  allowAdminFallback = false,
  fallbackUrl?: string
): string | null {
  const envUrl = Deno.env.get("PASSWORD_RESET_BASE_URL")?.trim();
  if (envUrl) {
    return envUrl;
  }

  if (allowAdminFallback && fallbackUrl) {
    try {
      const parsed = new URL(fallbackUrl.trim());
      const isSafeProtocol =
        parsed.protocol === "https:" ||
        (parsed.protocol === "http:" &&
          (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"));
      if (isSafeProtocol && parsed.pathname.endsWith("/reset-password.html")) {
        return `${parsed.origin}${parsed.pathname}`;
      }
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Revokes any previous active reset tokens for the user and inserts a fresh
 * single-use hashed token with a strict TTL.
 */
export async function issuePasswordResetToken(
  admin: SupabaseClient,
  params: {
    userId: string;
    createdBy?: string | null;
    ttlMinutes?: number;
  }
): Promise<{ rawToken: string; expiresAt: string }> {
  const now = new Date();
  const ttlMinutes = params.ttlMinutes ?? 30;
  const expiresAt = new Date(now.getTime() + ttlMinutes * 60_000).toISOString();
  const nowIso = now.toISOString();

  // Revoke any previously issued unused tokens for this user
  await admin
    .from("password_reset_tokens")
    .update({ revoked_at: nowIso })
    .eq("user_id", params.userId)
    .is("used_at", null)
    .is("revoked_at", null);

  const rawToken = generateRawResetToken();
  const tokenHash = await hashResetToken(rawToken);

  const { error } = await admin.from("password_reset_tokens").insert({
    user_id: params.userId,
    token_hash: tokenHash,
    created_by: params.createdBy ?? null,
    expires_at: expiresAt,
  });

  if (error) {
    throw new Error(`Failed to store password reset token: ${error.message}`);
  }

  return { rawToken, expiresAt };
}

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Sends a password reset email via Resend REST API.
 * Requires RESEND_API_KEY secret in Supabase Edge Functions.
 */
export async function sendPasswordResetEmail(params: {
  to: string;
  fullName?: string;
  resetUrl: string;
  ttlMinutes: number;
  initiatedByAdmin?: boolean;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = Deno.env.get("RESEND_API_KEY")?.trim();
  const from = Deno.env.get("EMAIL_FROM")?.trim() || DEFAULT_FROM_EMAIL;

  if (!apiKey) {
    return {
      sent: false,
      error: "RESEND_API_KEY is not configured in Supabase Edge Function secrets",
    };
  }

  const greetingName = params.fullName?.trim()
    ? `, ${escapeHtml(params.fullName.trim())}`
    : "";
  const safeUrl = escapeHtml(params.resetUrl);
  const introText = params.initiatedByAdmin
    ? "Адміністратор системи «Мій адвокат» ініціював скидання пароля для вашого акаунту."
    : "Ми отримали запит на відновлення пароля для вашого акаунту в застосунку «Мій адвокат».";

  const html = `
<!DOCTYPE html>
<html lang="uk">
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#09090b;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;padding:28px;">
      <h2 style="margin:0 0 12px;font-size:20px;color:#09090b;">Відновлення пароля — Мій адвокат</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#27272a;">
        Вітаємо${greetingName}! ${introText}
      </p>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.5;color:#27272a;">
        Натисніть кнопку нижче, щоб встановити новий пароль. Посилання є одноразовим і діє протягом <strong>${params.ttlMinutes} хвилин</strong>.
      </p>
      <a href="${safeUrl}" style="display:inline-block;background:#18181b;color:#fafafa;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:600;">
        Встановити новий пароль
      </a>
      <p style="margin:22px 0 0;font-size:12px;line-height:1.5;color:#71717a;">
        Якщо кнопка не працює, скопіюйте це посилання у браузер:<br/>
        <span style="word-break:break-all;color:#3f3f46;">${safeUrl}</span>
      </p>
      <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#71717a;">
        Якщо ви не запитували зміну пароля, просто проігноруйте цей лист — ваш поточний пароль залишиться без змін.
      </p>
    </div>
  </body>
</html>`.trim();

  const text = [
    `Відновлення пароля — Мій адвокат`,
    ``,
    `${introText}`,
    `Перейдіть за одноразовим посиланням (діє ${params.ttlMinutes} хв):`,
    params.resetUrl,
    ``,
    `Якщо ви не запитували зміну пароля, проігноруйте цей лист.`,
  ].join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: "Відновлення пароля — Мій адвокат",
      html,
      text,
    }),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    return { sent: false, error: bodyText || `HTTP ${res.status}` };
  }

  return { sent: true };
}
