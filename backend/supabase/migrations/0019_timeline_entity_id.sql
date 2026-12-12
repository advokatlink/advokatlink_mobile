-- ============================================================================
-- Migration 0019: Add entity_id to timeline_events for exact deep-linking
-- ============================================================================

ALTER TABLE public.timeline_events
  ADD COLUMN IF NOT EXISTS entity_id uuid;

CREATE INDEX IF NOT EXISTS idx_timeline_entity
  ON public.timeline_events (workspace_id, event_type, entity_id)
  WHERE entity_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.log_hearing_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id uuid;
BEGIN
  SELECT client_id INTO v_client_id
  FROM public.cases
  WHERE workspace_id = NEW.workspace_id AND id = NEW.case_id;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      v_client_id,
      NEW.case_id,
      NEW.id,
      'hearing',
      'Призначено судове засідання',
      NEW.court_name || COALESCE(', ' || NEW.courtroom, ''),
      false
    );
  ELSIF TG_OP = 'UPDATE' AND (
    NEW.starts_at IS DISTINCT FROM OLD.starts_at
    OR NEW.court_name IS DISTINCT FROM OLD.court_name
    OR NEW.courtroom IS DISTINCT FROM OLD.courtroom
    OR NEW.format IS DISTINCT FROM OLD.format
    OR NEW.status IS DISTINCT FROM OLD.status
  ) THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      v_client_id,
      NEW.case_id,
      NEW.id,
      'hearing',
      'Оновлено розклад судового засідання',
      NEW.court_name || COALESCE(', ' || NEW.courtroom, ''),
      false
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_task_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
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
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_invoice_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.status <> 'draft')
     OR (TG_OP = 'UPDATE' AND OLD.status = 'draft' AND NEW.status = 'issued') THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'invoice',
      'Виставлено рахунок № ' || NEW.invoice_number,
      NEW.service_title || ' — ' || NEW.amount::text || ' грн',
      false
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'paid' AND OLD.status IS DISTINCT FROM 'paid' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'invoice',
      'Підтверджено оплату рахунку № ' || NEW.invoice_number,
      NEW.amount::text || ' грн',
      false
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'partially_paid' AND (
    OLD.status IS DISTINCT FROM 'partially_paid'
    OR OLD.paid_amount IS DISTINCT FROM NEW.paid_amount
  ) THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'invoice',
      'Частково сплачено рахунок № ' || NEW.invoice_number,
      'Сплачено ' || NEW.paid_amount::text || ' з ' || NEW.amount::text || ' грн',
      false
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, entity_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      NEW.id,
      'invoice',
      'Скасовано рахунок № ' || NEW.invoice_number,
      NEW.service_title,
      false
    );
  END IF;
  RETURN NEW;
END;
$$;
