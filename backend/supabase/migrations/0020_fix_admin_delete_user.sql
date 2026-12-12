-- ============================================================================
-- Migration 0020: Fix admin_delete_user (case_state_history FK + auto-delete
--                 sole-owner workspace)
-- ============================================================================
-- 1. Change `case_state_history.created_by` FK to `ON DELETE SET NULL` so
--    deleting a user who logged case state updates never fails with a FK error.
-- 2. Update `public.admin_delete_user(uuid)` to:
--    - Automatically delete workspaces where the user is the sole active
--      lawyer/owner (via `public.admin_delete_workspace`) instead of raising
--      `USER_OWNS_WORKSPACE`.
--    - Explicitly clear `case_state_history.created_by` before deleting the
--      user's profile.
-- ============================================================================

ALTER TABLE public.case_state_history
  DROP CONSTRAINT IF EXISTS case_state_history_created_by_fkey;

ALTER TABLE public.case_state_history
  ADD CONSTRAINT case_state_history_created_by_fkey
  FOREIGN KEY (created_by)
  REFERENCES public.profiles(id)
  ON DELETE SET NULL;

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

  -- For workspaces owned by this user: transfer ownership to another active
  -- lawyer if one exists; otherwise delete the workspace atomically.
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
      PERFORM public.admin_delete_workspace(v_ws.id);
    END IF;
  END LOOP;

  -- Clean up non-essential references
  UPDATE public.workspaces SET created_by = NULL WHERE created_by = p_user_id;
  UPDATE public.workspace_members SET invited_by = NULL WHERE invited_by = p_user_id;
  UPDATE public.workspace_invites SET accepted_by = NULL WHERE accepted_by = p_user_id;
  UPDATE public.case_state_history SET created_by = NULL WHERE created_by = p_user_id;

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
