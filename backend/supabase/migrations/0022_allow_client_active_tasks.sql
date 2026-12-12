-- ============================================================================
-- Migration 0022: Allow clients to create active (`in_progress`) tasks
-- ============================================================================
-- Task statuses in the mobile app were simplified to active (`in_progress`)
-- and completed (`done`), removing the `pending_approval` approval workflow.
-- Update `tasks_propose_client` RLS policy so clients can insert tasks with
-- `status = 'in_progress'` while keeping `pending_approval` allowed for
-- backwards compatibility with older app builds.
-- ============================================================================

DROP POLICY IF EXISTS tasks_propose_client ON public.tasks;

CREATE POLICY tasks_propose_client ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_workspace_client(workspace_id)
    AND client_id = (select auth.uid())
    AND visibility = 'client'
    AND proposed_by_client = true
    AND status IN ('pending_approval', 'in_progress')
    AND is_active = true
    AND (case_id IS NULL OR public.is_client_case_owner(workspace_id, case_id))
  );
