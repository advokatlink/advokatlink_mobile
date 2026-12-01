-- ============================================================================
-- Migration 0002: Strict Multi-Tenant Row Level Security (RLS)
-- ============================================================================
-- Guarantees:
--   1. Zero cross-workspace data visibility between different lawyers.
--   2. `super_admin` can ONLY view workspace & lawyer provisioning metadata,
--      and has ZERO client-API access to cases, notes, messages, invoices, etc.
--   3. `case_notes` is 100% inaccessible to `client` role.
--   4. Draft invoices/proposals, internal tasks, and lawyer_only timeline
--      events are hidden from clients at the DB level.
--   5. Physical DELETE is blocked everywhere (except own device push tokens).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Security Helper Functions (SECURITY DEFINER, STABLE)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_super_admin = true
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_lawyer(p_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    JOIN public.workspaces w ON w.id = wm.workspace_id
    JOIN public.profiles p ON p.id = wm.user_id
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.role = 'lawyer'
      AND wm.is_active = true
      AND w.is_active = true
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_client(p_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    JOIN public.workspaces w ON w.id = wm.workspace_id
    JOIN public.profiles p ON p.id = wm.user_id
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.role = 'client'
      AND wm.is_active = true
      AND w.is_active = true
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_member(p_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    JOIN public.workspaces w ON w.id = wm.workspace_id
    JOIN public.profiles p ON p.id = wm.user_id
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.is_active = true
      AND w.is_active = true
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_profile(p_target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    -- Own profile
    p_target_user_id = auth.uid()
    -- Lawyer can view profiles of all members (including blocked clients) in their active workspace
    OR EXISTS (
      SELECT 1
      FROM public.workspace_members wm_me
      JOIN public.workspaces w ON w.id = wm_me.workspace_id
      JOIN public.profiles p_me ON p_me.id = wm_me.user_id
      JOIN public.workspace_members wm_target ON wm_target.workspace_id = wm_me.workspace_id
      WHERE wm_me.user_id = auth.uid()
        AND wm_me.role = 'lawyer'
        AND wm_me.is_active = true
        AND w.is_active = true
        AND p_me.is_active = true
        AND wm_target.user_id = p_target_user_id
    )
    -- Client can view ONLY their lawyer's profile in their active workspace (never other clients)
    OR EXISTS (
      SELECT 1
      FROM public.workspace_members wm_me
      JOIN public.workspaces w ON w.id = wm_me.workspace_id
      JOIN public.profiles p_me ON p_me.id = wm_me.user_id
      JOIN public.workspace_members wm_lawyer ON wm_lawyer.workspace_id = wm_me.workspace_id
      WHERE wm_me.user_id = auth.uid()
        AND wm_me.role = 'client'
        AND wm_me.is_active = true
        AND w.is_active = true
        AND p_me.is_active = true
        AND wm_lawyer.user_id = p_target_user_id
        AND wm_lawyer.role = 'lawyer'
        AND wm_lawyer.is_active = true
    )
    -- Super admin can view lawyer profiles (workspace owners) for administration
    OR (
      public.is_super_admin()
      AND EXISTS (
        SELECT 1
        FROM public.workspace_members wm
        WHERE wm.user_id = p_target_user_id
          AND wm.role = 'lawyer'
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.is_client_case_owner(p_workspace_id uuid, p_case_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_workspace_client(p_workspace_id)
    AND EXISTS (
      SELECT 1
      FROM public.cases c
      WHERE c.workspace_id = p_workspace_id
        AND c.id = p_case_id
        AND c.client_id = auth.uid()
        AND c.is_active = true
    );
$$;

-- Restrict direct execution of internal helpers to authenticated users
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_workspace_lawyer(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_workspace_client(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_workspace_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_view_profile(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_client_case_owner(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_workspace_lawyer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_workspace_client(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_workspace_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_profile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_client_case_owner(uuid, uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. Enable RLS on ALL tables
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hearings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timeline_events ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. Policies: Core Tables
-- ----------------------------------------------------------------------------

-- PROFILES
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO authenticated
  USING (public.can_view_profile(id));

CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() AND is_active = true)
  WITH CHECK (id = auth.uid() AND is_active = true);

-- WORKSPACES
CREATE POLICY workspaces_select ON public.workspaces
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_member(id)
    OR public.is_super_admin()
  );

CREATE POLICY workspaces_update_lawyer ON public.workspaces
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(id))
  WITH CHECK (public.is_workspace_lawyer(id));

-- WORKSPACE_MEMBERS
CREATE POLICY workspace_members_select ON public.workspace_members
  FOR SELECT TO authenticated
  USING (
    -- Lawyer sees all members of their workspace
    public.is_workspace_lawyer(workspace_id)
    -- Client sees their own membership and their lawyer's membership
    OR (
      public.is_workspace_client(workspace_id)
      AND (user_id = auth.uid() OR (role = 'lawyer' AND is_active = true))
    )
    -- Super admin sees membership metadata for workspace management
    OR public.is_super_admin()
  );

-- WORKSPACE_INVITES (created via Edge Function `invite-client`, accepted via `accept-invite`)
CREATE POLICY workspace_invites_select_lawyer ON public.workspace_invites
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY workspace_invites_revoke_lawyer ON public.workspace_invites
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id) AND status = 'pending')
  WITH CHECK (public.is_workspace_lawyer(workspace_id) AND status = 'revoked');

-- DEVICE_PUSH_TOKENS
CREATE POLICY push_tokens_select_own ON public.device_push_tokens
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY push_tokens_insert_own ON public.device_push_tokens
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY push_tokens_update_own ON public.device_push_tokens
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY push_tokens_delete_own ON public.device_push_tokens
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Policies: Domain Tables (Zero access for super_admin & other workspaces)
-- ----------------------------------------------------------------------------

-- CASES
CREATE POLICY cases_select_lawyer ON public.cases
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY cases_select_client ON public.cases
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND is_active = true
  );

CREATE POLICY cases_insert_lawyer ON public.cases
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

CREATE POLICY cases_update_lawyer ON public.cases
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- CASE_NOTES (STRICTLY LAWYER ONLY — NEVER VISIBLE TO CLIENTS)
CREATE POLICY case_notes_select_lawyer ON public.case_notes
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY case_notes_insert_lawyer ON public.case_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_workspace_lawyer(workspace_id)
    AND author_id = auth.uid()
  );

CREATE POLICY case_notes_update_lawyer ON public.case_notes
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- CASE_DOCUMENTS (Google Drive links only)
CREATE POLICY case_documents_select_lawyer ON public.case_documents
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY case_documents_select_client ON public.case_documents
  FOR SELECT TO authenticated
  USING (
    is_active = true
    AND public.is_client_case_owner(workspace_id, case_id)
  );

CREATE POLICY case_documents_insert_lawyer ON public.case_documents
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

CREATE POLICY case_documents_update_lawyer ON public.case_documents
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- HEARINGS
CREATE POLICY hearings_select_lawyer ON public.hearings
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY hearings_select_client ON public.hearings
  FOR SELECT TO authenticated
  USING (
    is_active = true
    AND public.is_client_case_owner(workspace_id, case_id)
  );

CREATE POLICY hearings_insert_lawyer ON public.hearings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

CREATE POLICY hearings_update_lawyer ON public.hearings
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- TASKS
CREATE POLICY tasks_select_lawyer ON public.tasks
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY tasks_select_client ON public.tasks
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND visibility = 'client'
    AND is_active = true
  );

CREATE POLICY tasks_insert_lawyer ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- Clients may only PROPOSE tasks for themselves, pending lawyer approval
CREATE POLICY tasks_propose_client ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND visibility = 'client'
    AND proposed_by_client = true
    AND status = 'pending_approval'
    AND is_active = true
    AND (case_id IS NULL OR public.is_client_case_owner(workspace_id, case_id))
  );

CREATE POLICY tasks_update_lawyer ON public.tasks
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- SERVICES_CATALOG
CREATE POLICY services_select_lawyer ON public.services_catalog
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY services_select_client ON public.services_catalog
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND is_active = true
  );

CREATE POLICY services_insert_lawyer ON public.services_catalog
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

CREATE POLICY services_update_lawyer ON public.services_catalog
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- PROPOSALS
CREATE POLICY proposals_select_lawyer ON public.proposals
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY proposals_select_client ON public.proposals
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND status <> 'draft'
    AND is_active = true
  );

CREATE POLICY proposals_insert_lawyer ON public.proposals
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

CREATE POLICY proposals_update_lawyer ON public.proposals
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- INVOICES
CREATE POLICY invoices_select_lawyer ON public.invoices
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY invoices_select_client ON public.invoices
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND status <> 'draft'
    AND is_active = true
  );

CREATE POLICY invoices_insert_lawyer ON public.invoices
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

CREATE POLICY invoices_update_lawyer ON public.invoices
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- MESSAGES (Read status updated via secure RPC `mark_dialog_read`)
CREATE POLICY messages_select_lawyer ON public.messages
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY messages_select_client ON public.messages
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND is_active = true
  );

CREATE POLICY messages_insert_lawyer ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_workspace_lawyer(workspace_id)
    AND sender_id = auth.uid()
  );

CREATE POLICY messages_insert_client ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND sender_id = auth.uid()
    AND (case_id IS NULL OR public.is_client_case_owner(workspace_id, case_id))
  );

-- TIMELINE_EVENTS (populated automatically by DB triggers)
CREATE POLICY timeline_select_lawyer ON public.timeline_events
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

CREATE POLICY timeline_select_client ON public.timeline_events
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
    AND lawyer_only = false
  );
