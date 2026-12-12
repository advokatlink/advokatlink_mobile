-- ============================================================================
-- Migration 0025: Prevent lawyers from soft-deleting client-proposed tasks
-- ============================================================================

DROP POLICY IF EXISTS tasks_update_lawyer ON public.tasks;

CREATE POLICY tasks_update_lawyer ON public.tasks
  FOR UPDATE TO authenticated
  USING (
    public.is_workspace_lawyer(workspace_id)
    AND NOT (proposed_by_client = true AND status = 'draft')
  )
  WITH CHECK (
    public.is_workspace_lawyer(workspace_id)
    AND NOT (proposed_by_client = true AND (is_active = false OR deleted_at IS NOT NULL))
  );
