#!/usr/bin/env node
/**
 * Global Admin CLI helper (Phase 1) — creates a new isolated lawyer workspace
 * via the `admin-create-workspace` Edge Function.
 *
 * Usage:
 *   node backend/scripts/create-workspace.mjs \
 *     --admin-email admin@mylawyer.local \
 *     --admin-password TestPass123! \
 *     --workspace-title "Адвокатський кабінет Іваненка" \
 *     --lawyer-name "Іваненко Петро" \
 *     --lawyer-email "ivanenko@example.com" \
 *     --lawyer-phone "+380671234567"
 */

import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
      args[key] = val;
    }
  }
  return args;
}

loadEnvLocal();
const args = parseArgs(process.argv.slice(2));

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !publishableKey) {
  console.error("Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local");
  process.exit(1);
}

const required = ["admin-email", "admin-password", "workspace-title", "lawyer-name", "lawyer-email"];
for (const key of required) {
  if (!args[key]) {
    console.error(`Missing required argument --${key}`);
    process.exit(1);
  }
}

async function main() {
  // 1. Authenticate as super_admin
  const authRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: publishableKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: args["admin-email"],
      password: args["admin-password"],
    }),
  });
  const authData = await authRes.json();
  if (!authRes.ok || !authData.access_token) {
    console.error("Super admin login failed:", authData);
    process.exit(1);
  }

  // 2. Call admin-create-workspace Edge Function
  const fnRes = await fetch(`${supabaseUrl}/functions/v1/admin-create-workspace`, {
    method: "POST",
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${authData.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      workspace_title: args["workspace-title"],
      lawyer_full_name: args["lawyer-name"],
      lawyer_email: args["lawyer-email"],
      lawyer_phone: args["lawyer-phone"],
      default_iban: args["default-iban"],
      certificate_number: args["certificate-number"],
      certificate_date: args["certificate-date"],
      certificate_issued_by: args["certificate-issued-by"],
      temporary_password: args["temporary-password"],
    }),
  });

  const fnData = await fnRes.json();
  if (!fnRes.ok) {
    console.error("admin-create-workspace failed:", fnData);
    process.exit(1);
  }

  console.log("Workspace created successfully:");
  console.log(JSON.stringify(fnData, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
