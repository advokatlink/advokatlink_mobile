-- ============================================================================
-- Migration 0010: Add 'note' to timeline_event_type & update note trigger
-- ============================================================================
-- Ensures personal lawyer notes logged into `public.timeline_events` have
-- `event_type = 'note'` instead of `'task'`.
-- ============================================================================

ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'note';

CREATE OR REPLACE FUNCTION public.log_case_note_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id uuid;
  v_case_number text;
BEGIN
  SELECT client_id, case_number INTO v_client_id, v_case_number
  FROM public.cases
  WHERE workspace_id = NEW.workspace_id AND id = NEW.case_id;

  INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
  VALUES (
    NEW.workspace_id,
    v_client_id,
    NEW.case_id,
    'note',
    'Додано внутрішню нотатку по справі № ' || COALESCE(v_case_number, ''),
    left(NEW.content, 200),
    true
  );
  RETURN NEW;
END;
$$;
