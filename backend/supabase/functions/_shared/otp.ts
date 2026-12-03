import { SupabaseClient } from "npm:@supabase/supabase-js@2";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInviteCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return `ML-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}`;
}

/**
 * Finds an existing auth user by email (via profiles or auth admin) or creates one
 * with email_confirm=true so Email OTP works even when public signup is disabled.
 */
export async function ensureAuthUser(
  admin: SupabaseClient,
  email: string,
  fullName: string
): Promise<{ userId: string; isNew: boolean }> {
  const normalized = email.trim().toLowerCase();

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .ilike("email", normalized)
    .maybeSingle();

  if (existingProfile?.id) {
    return { userId: existingProfile.id, isNew: false };
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: normalized,
    email_confirm: true,
    user_metadata: { full_name: fullName, needs_password_setup: true },
  });

  if (!createErr && created?.user) {
    return { userId: created.user.id, isNew: true };
  }

  // User might already exist in auth.users without a profiles row
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({
    perPage: 1000,
  });
  if (listErr) {
    throw new Error(createErr?.message ?? listErr.message);
  }
  const found = listData.users.find(
    (u) => u.email?.toLowerCase() === normalized
  );
  if (!found) {
    throw new Error(createErr?.message ?? "Failed to create or locate auth user");
  }
  return { userId: found.id, isNew: false };
}

/**
 * Triggers Supabase Auth to send a 6-digit Email OTP to an existing user.
 * Works with enable_signup=false because create_user is explicitly false.
 */
export async function sendOtpEmail(email: string): Promise<{ sent: boolean; error?: string }> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !anonKey) {
    return { sent: false, error: "Missing SUPABASE_URL or SUPABASE_ANON_KEY" };
  }

  const res = await fetch(`${supabaseUrl}/auth/v1/otp`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      create_user: false,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { sent: false, error: text || `HTTP ${res.status}` };
  }
  return { sent: true };
}
