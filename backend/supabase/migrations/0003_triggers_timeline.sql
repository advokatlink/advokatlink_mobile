-- ============================================================================
-- Migration 0003: Triggers, Column Guards, Timeline Automation & Secure RPCs
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Generic updated_at Trigger
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_workspaces_updated_at BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_workspace_members_updated_at BEFORE UPDATE ON public.workspace_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_workspace_invites_updated_at BEFORE UPDATE ON public.workspace_invites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_device_push_tokens_updated_at BEFORE UPDATE ON public.device_push_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_cases_updated_at BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_case_notes_updated_at BEFORE UPDATE ON public.case_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_case_documents_updated_at BEFORE UPDATE ON public.case_documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_hearings_updated_at BEFORE UPDATE ON public.hearings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_services_catalog_updated_at BEFORE UPDATE ON public.services_catalog
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_proposals_updated_at BEFORE UPDATE ON public.proposals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Sensitive Column Guards (Protect from privilege escalation via REST)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    IF NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin THEN
      RAISE EXCEPTION 'Cannot modify is_super_admin via client API';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      RAISE EXCEPTION 'Use dedicated Edge Function to deactivate or delete account';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Email changes must go through Supabase Auth';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_sensitive_columns();

CREATE OR REPLACE FUNCTION public.guard_workspace_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
      RAISE EXCEPTION 'Only super_admin via Edge Function may change workspace ownership or active status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_workspace_columns
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.guard_workspace_sensitive_columns();

-- ----------------------------------------------------------------------------
-- 3. Automatic Case Public State Timestamp
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.sync_case_public_state_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.public_case_state IS DISTINCT FROM OLD.public_case_state THEN
    NEW.public_state_updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_cases_public_state_ts
  BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.sync_case_public_state_timestamp();

-- ----------------------------------------------------------------------------
-- 4. Automatic Timeline Events Triggers (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.log_case_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.id,
      'case',
      'Відкрито справу № ' || NEW.case_number,
      NEW.title,
      false
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.public_case_state IS DISTINCT FROM OLD.public_case_state THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.id,
      'case',
      'Оновлено стан справи № ' || NEW.case_number,
      NEW.public_case_state,
      false
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_timeline_cases
  AFTER INSERT OR UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.log_case_timeline();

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
    'task',
    'Додано внутрішню нотатку по справі № ' || COALESCE(v_case_number, ''),
    left(NEW.content, 200),
    true
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_timeline_case_notes
  AFTER INSERT ON public.case_notes
  FOR EACH ROW EXECUTE FUNCTION public.log_case_note_timeline();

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
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      v_client_id,
      NEW.case_id,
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
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      v_client_id,
      NEW.case_id,
      'hearing',
      'Оновлено розклад судового засідання',
      NEW.court_name || COALESCE(', ' || NEW.courtroom, ''),
      false
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_timeline_hearings
  AFTER INSERT OR UPDATE ON public.hearings
  FOR EACH ROW EXECUTE FUNCTION public.log_hearing_timeline();

CREATE OR REPLACE FUNCTION public.log_task_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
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
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      'task',
      'Адвокат погодив завдання',
      NEW.title,
      NEW.visibility = 'internal'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_timeline_tasks
  AFTER INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.log_task_timeline();

CREATE OR REPLACE FUNCTION public.log_invoice_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.status <> 'draft')
     OR (TG_OP = 'UPDATE' AND OLD.status = 'draft' AND NEW.status = 'issued') THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      'invoice',
      'Виставлено рахунок № ' || NEW.invoice_number,
      NEW.service_title || ' — ' || NEW.amount::text || ' грн',
      false
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'paid' AND OLD.status IS DISTINCT FROM 'paid' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      'invoice',
      'Підтверджено оплату рахунку № ' || NEW.invoice_number,
      NEW.amount::text || ' грн',
      false
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    INSERT INTO public.timeline_events (workspace_id, client_id, case_id, event_type, title, description, lawyer_only)
    VALUES (
      NEW.workspace_id,
      NEW.client_id,
      NEW.case_id,
      'invoice',
      'Скасовано рахунок № ' || NEW.invoice_number,
      NEW.service_title,
      false
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_timeline_invoices
  AFTER INSERT OR UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.log_invoice_timeline();

-- ----------------------------------------------------------------------------
-- 5. Secure RPC Helpers (For Client/Lawyer Actions Without Overbroad UPDATEs)
-- ----------------------------------------------------------------------------

-- Mark all unread messages from the other party in a dialog as read
CREATE OR REPLACE FUNCTION public.mark_dialog_read(
  p_workspace_id uuid,
  p_client_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated integer;
BEGIN
  IF NOT (
    public.is_workspace_lawyer(p_workspace_id)
    OR (public.is_workspace_client(p_workspace_id) AND p_client_id = auth.uid())
  ) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  UPDATE public.messages
  SET read_at = now()
  WHERE workspace_id = p_workspace_id
    AND client_id = p_client_id
    AND sender_id <> auth.uid()
    AND read_at IS NULL
    AND is_active = true;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$;

-- Allow client to accept or decline a sent proposal without exposing full UPDATE
CREATE OR REPLACE FUNCTION public.respond_to_proposal(
  p_proposal_id uuid,
  p_decision public.proposal_status
)
RETURNS public.proposals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.proposals;
BEGIN
  IF p_decision NOT IN ('accepted', 'declined') THEN
    RAISE EXCEPTION 'Decision must be accepted or declined';
  END IF;

  SELECT * INTO v_row
  FROM public.proposals
  WHERE id = p_proposal_id
    AND client_id = auth.uid()
    AND status = 'sent'
    AND is_active = true;

  IF NOT FOUND OR NOT public.is_workspace_client(v_row.workspace_id) THEN
    RAISE EXCEPTION 'Proposal not found or forbidden';
  END IF;

  UPDATE public.proposals
  SET status = p_decision, updated_at = now()
  WHERE id = p_proposal_id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_dialog_read(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.respond_to_proposal(uuid, public.proposal_status) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_dialog_read(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_proposal(uuid, public.proposal_status) TO authenticated;
