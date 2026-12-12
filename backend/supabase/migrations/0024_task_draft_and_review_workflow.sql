-- ============================================================================
-- Migration 0024: Client task draft & lawyer review workflow
-- ============================================================================
-- 1. Hide client drafts from lawyers (`tasks_select_lawyer`).
-- 2. Allow clients to insert tasks as 'draft' or 'pending_approval'.
-- 3. Allow clients to update/submit/soft-delete their own 'draft' tasks.
-- 4. Update `log_task_timeline()` so drafts do not log timeline events,
--    submitting a draft logs a client proposal, and rejecting logs rejection.
-- ============================================================================

DROP POLICY IF EXISTS tasks_select_lawyer ON public.tasks;

CREATE POLICY tasks_select_lawyer ON public.tasks
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_lawyer(workspace_id)
    AND NOT (proposed_by_client = true AND status = 'draft')
  );

DROP POLICY IF EXISTS tasks_propose_client ON public.tasks;

CREATE POLICY tasks_propose_client ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_workspace_client(workspace_id)
    AND client_id = (select auth.uid())
    AND visibility = 'client'
    AND proposed_by_client = true
    AND status IN ('draft', 'pending_approval', 'in_progress')
    AND is_active = true
    AND (case_id IS NULL OR public.is_client_case_owner(workspace_id, case_id))
  );

DROP POLICY IF EXISTS tasks_update_client ON public.tasks;

CREATE POLICY tasks_update_client ON public.tasks
  FOR UPDATE TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = (select auth.uid())
    AND visibility = 'client'
    AND proposed_by_client = true
    AND status = 'draft'
    AND is_active = true
  )
  WITH CHECK (
    public.is_workspace_client(workspace_id)
    AND client_id = (select auth.uid())
    AND visibility = 'client'
    AND proposed_by_client = true
    AND status IN ('draft', 'pending_approval')
    AND (case_id IS NULL OR public.is_client_case_owner(workspace_id, case_id))
  );

CREATE OR REPLACE FUNCTION public.log_task_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status <> 'draft' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'task',
      CASE
        WHEN NEW.proposed_by_client THEN 'Клієнт запропонував завдання'
        ELSE 'Додано завдання'
      END,
      NEW.title,
      NEW.visibility = 'internal'
    );
  ELSIF TG_OP = 'UPDATE'
    AND OLD.status = 'draft'
    AND NEW.status = 'pending_approval' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'task',
      'Клієнт запропонував завдання',
      NEW.title,
      NEW.visibility = 'internal'
    );
  ELSIF TG_OP = 'UPDATE'
    AND OLD.status = 'pending_approval'
    AND NEW.status IN ('todo', 'in_progress') THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'task',
      'Адвокат погодив завдання',
      NEW.title,
      NEW.visibility = 'internal'
    );
  ELSIF TG_OP = 'UPDATE'
    AND OLD.status = 'pending_approval'
    AND NEW.status = 'rejected' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'task',
      'Адвокат відхилив завдання',
      NEW.title,
      NEW.visibility = 'internal'
    );
  END IF;
  RETURN NEW;
END;
$$;
