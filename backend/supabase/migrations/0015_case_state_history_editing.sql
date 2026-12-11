-- ============================================================================
-- Migration 0015: Inline Editing for `public.case_state_history`
-- ============================================================================
-- Allows lawyers to edit historical case state entries, records the edit
-- timestamp in `updated_at`, and keeps `cases.public_case_state` in sync if
-- the most recent history entry is edited (without creating duplicate rows).
-- ============================================================================

-- 1. Add nullable updated_at column (NULL means never edited)
ALTER TABLE public.case_state_history
  ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- 2. Allow workspace lawyers to UPDATE case_state_history rows
DROP POLICY IF EXISTS case_state_history_update_lawyer ON public.case_state_history;
CREATE POLICY case_state_history_update_lawyer ON public.case_state_history
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- 3. Set updated_at automatically when state_text is edited
CREATE OR REPLACE FUNCTION public.touch_case_state_history_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.state_text IS DISTINCT FROM OLD.state_text THEN
    NEW.state_text := trim(NEW.state_text);
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_case_state_history_updated_at ON public.case_state_history;
CREATE TRIGGER trg_case_state_history_updated_at
  BEFORE UPDATE OF state_text ON public.case_state_history
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_case_state_history_updated_at();

-- 4. Guard log_case_state_history() so syncing an edited latest entry back to
--    `cases.public_case_state` does not create a duplicate history row
CREATE OR REPLACE FUNCTION public.log_case_state_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF length(trim(COALESCE(NEW.public_case_state, ''))) > 0 THEN
      INSERT INTO public.case_state_history (
        workspace_id,
        case_id,
        state_text,
        created_by,
        created_at
      )
      VALUES (
        NEW.workspace_id,
        NEW.id,
        trim(NEW.public_case_state),
        auth.uid(),
        COALESCE(NEW.public_state_updated_at, now())
      );
    END IF;
  ELSIF TG_OP = 'UPDATE'
    AND NEW.public_case_state IS DISTINCT FROM OLD.public_case_state
    AND length(trim(COALESCE(NEW.public_case_state, ''))) > 0
  THEN
    INSERT INTO public.case_state_history (
      workspace_id,
      case_id,
      state_text,
      created_by,
      created_at
    )
    VALUES (
      NEW.workspace_id,
      NEW.id,
      trim(NEW.public_case_state),
      auth.uid(),
      COALESCE(NEW.public_state_updated_at, now())
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Also guard log_case_timeline() & sync_case_public_state_timestamp() when synced from a history edit
CREATE OR REPLACE FUNCTION public.sync_case_public_state_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF pg_trigger_depth() <= 1 AND NEW.public_case_state IS DISTINCT FROM OLD.public_case_state THEN
    NEW.public_state_updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_case_timeline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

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

-- 5. Sync edited latest history entry back to cases.public_case_state
CREATE OR REPLACE FUNCTION public.sync_latest_state_history_to_case()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_latest_id uuid;
BEGIN
  IF NEW.state_text IS NOT DISTINCT FROM OLD.state_text THEN
    RETURN NEW;
  END IF;

  SELECT h.id INTO v_latest_id
  FROM public.case_state_history h
  WHERE h.workspace_id = NEW.workspace_id
    AND h.case_id = NEW.case_id
  ORDER BY h.created_at DESC, h.id DESC
  LIMIT 1;

  IF v_latest_id = NEW.id THEN
    UPDATE public.cases
    SET public_case_state = NEW.state_text
    WHERE workspace_id = NEW.workspace_id
      AND id = NEW.case_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_case_state_history_sync_case ON public.case_state_history;
CREATE TRIGGER trg_case_state_history_sync_case
  AFTER UPDATE OF state_text ON public.case_state_history
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_latest_state_history_to_case();
