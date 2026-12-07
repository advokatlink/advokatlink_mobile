-- ============================================================================
-- Migration 0005: Password Reset Tokens & Super Admin Delete RPCs
-- ============================================================================
-- Security guarantees:
--   1. `password_reset_tokens` stores ONLY SHA-256 hashes of high-entropy
--      tokens (never raw tokens).
--   2. RLS is enabled on `password_reset_tokens` with ZERO policies for
--      `anon` or `authenticated` — strictly `service_role` (Edge Functions).
--   3. `admin_delete_workspace` and `admin_delete_user` are SECURITY DEFINER
--      functions restricted exclusively to `service_role`, executing atomic
--      cascading deletes in FK dependency order.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Password Reset Tokens Table
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_created
  ON public.password_reset_tokens (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_active
  ON public.password_reset_tokens (token_hash)
  WHERE used_at IS NULL AND revoked_at IS NULL;

ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke direct access from client roles (Edge Functions use service_role)
REVOKE ALL ON TABLE public.password_reset_tokens FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Atomic Workspace Deletion (service_role only)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_delete_workspace(p_workspace_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.workspaces WHERE id = p_workspace_id
  ) INTO v_exists;

  IF NOT v_exists THEN
    RETURN false;
  END IF;

  -- Delete in strict FK dependency order
  DELETE FROM public.timeline_events WHERE workspace_id = p_workspace_id;
  DELETE FROM public.messages WHERE workspace_id = p_workspace_id;
  DELETE FROM public.invoices WHERE workspace_id = p_workspace_id;
  DELETE FROM public.proposals WHERE workspace_id = p_workspace_id;
  DELETE FROM public.services_catalog WHERE workspace_id = p_workspace_id;
  DELETE FROM public.tasks WHERE workspace_id = p_workspace_id;
  DELETE FROM public.hearings WHERE workspace_id = p_workspace_id;
  DELETE FROM public.case_documents WHERE workspace_id = p_workspace_id;
  DELETE FROM public.case_notes WHERE workspace_id = p_workspace_id;
  DELETE FROM public.cases WHERE workspace_id = p_workspace_id;
  DELETE FROM public.workspace_invites WHERE workspace_id = p_workspace_id;
  DELETE FROM public.workspace_members WHERE workspace_id = p_workspace_id;
  DELETE FROM public.workspaces WHERE id = p_workspace_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_workspace(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_workspace(uuid) TO service_role;

-- ----------------------------------------------------------------------------
-- 3. Atomic User Deletion from Public Schema (service_role only)
--    Caller (Edge Function) deletes the user from auth.users afterwards.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_ws record;
  v_replacement_owner uuid;
BEGIN
  SELECT email INTO v_email FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Check workspaces owned by this user: transfer to another lawyer if available,
  -- otherwise reject so super_admin explicitly deletes the workspace first.
  FOR v_ws IN
    SELECT id, title FROM public.workspaces WHERE owner_id = p_user_id
  LOOP
    SELECT wm.user_id INTO v_replacement_owner
    FROM public.workspace_members wm
    WHERE wm.workspace_id = v_ws.id
      AND wm.role = 'lawyer'
      AND wm.user_id <> p_user_id
      AND wm.is_active = true
    ORDER BY wm.joined_at ASC
    LIMIT 1;

    IF v_replacement_owner IS NOT NULL THEN
      UPDATE public.workspaces
      SET owner_id = v_replacement_owner
      WHERE id = v_ws.id;
    ELSE
      RAISE EXCEPTION 'USER_OWNS_WORKSPACE:%', v_ws.title;
    END IF;
  END LOOP;

  -- Clean up non-essential references
  UPDATE public.workspaces SET created_by = NULL WHERE created_by = p_user_id;
  UPDATE public.workspace_members SET invited_by = NULL WHERE invited_by = p_user_id;
  UPDATE public.workspace_invites SET accepted_by = NULL WHERE accepted_by = p_user_id;

  -- Remove tokens
  DELETE FROM public.password_reset_tokens WHERE user_id = p_user_id;
  UPDATE public.password_reset_tokens SET created_by = NULL WHERE created_by = p_user_id;
  DELETE FROM public.device_push_tokens WHERE user_id = p_user_id;

  -- Remove timeline events referencing this user or their cases
  DELETE FROM public.timeline_events
  WHERE client_id = p_user_id
     OR case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  -- Remove messages involving this user or their cases
  DELETE FROM public.messages
  WHERE client_id = p_user_id
     OR sender_id = p_user_id
     OR case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  -- Remove invoices, proposals, tasks for this user or their cases
  DELETE FROM public.invoices
  WHERE client_id = p_user_id
     OR case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  DELETE FROM public.proposals
  WHERE client_id = p_user_id
     OR case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  DELETE FROM public.tasks
  WHERE client_id = p_user_id
     OR case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  -- Remove case children & cases for this user
  DELETE FROM public.case_notes
  WHERE author_id = p_user_id
     OR case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  DELETE FROM public.case_documents
  WHERE case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  DELETE FROM public.hearings
  WHERE case_id IN (SELECT id FROM public.cases WHERE client_id = p_user_id);

  DELETE FROM public.cases WHERE client_id = p_user_id;

  -- Remove invites sent by or addressed to this user
  DELETE FROM public.workspace_invites
  WHERE invited_by = p_user_id
     OR lower(client_email) = lower(v_email);

  -- Remove memberships and profile
  DELETE FROM public.workspace_members WHERE user_id = p_user_id;
  DELETE FROM public.profiles WHERE id = p_user_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_user(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(uuid) TO service_role;
