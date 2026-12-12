import { SupabaseClient, User } from "npm:@supabase/supabase-js@2";

export interface AuthenticatedContext {
  user: User;
  profile: {
    id: string;
    email: string;
    full_name: string;
    is_super_admin: boolean;
    is_system_admin: boolean;
    is_active: boolean;
  };
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function requireAuthenticatedUser(
  req: Request,
  admin: SupabaseClient
): Promise<AuthenticatedContext> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AuthError("Missing or invalid Authorization header", 401);
  }

  const token = authHeader.slice(7).trim();
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) {
    throw new AuthError("Invalid or expired session token", 401);
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id, email, full_name, is_super_admin, is_system_admin, is_active")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    throw new AuthError("User profile not found", 403);
  }
  if (!profile.is_active) {
    throw new AuthError("User account is deactivated", 403);
  }

  return { user: userData.user, profile };
}

export async function requireSuperAdmin(
  req: Request,
  admin: SupabaseClient
): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedUser(req, admin);
  if (!ctx.profile.is_super_admin && !ctx.profile.is_system_admin) {
    throw new AuthError("Потрібні права адміністратора", 403);
  }
  return ctx;
}

export async function requireWorkspaceLawyer(
  req: Request,
  admin: SupabaseClient,
  workspaceId: string
): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedUser(req, admin);

  const { data: membership, error } = await admin
    .from("workspace_members")
    .select("id, role, is_active, workspaces!inner(id, is_active)")
    .eq("workspace_id", workspaceId)
    .eq("user_id", ctx.user.id)
    .eq("role", "lawyer")
    .eq("is_active", true)
    .maybeSingle();

  if (error || !membership) {
    throw new AuthError("Active lawyer membership in this workspace is required", 403);
  }

  const ws = membership.workspaces as unknown as { id: string; is_active: boolean };
  if (!ws?.is_active) {
    throw new AuthError("Workspace is suspended", 403);
  }

  return ctx;
}
