-- ============================================================================
-- Migration 0014: Case Public State History (`public.case_state_history`)
-- ============================================================================
-- Stores an append-only chronological history of every `public_case_state`
-- change on a case so lawyers and clients can inspect the full timeline of
-- case progress updates.
-- ============================================================================

-- 1. Create table
CREATE TABLE IF NOT EXISTS public.case_state_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  case_id uuid NOT NULL,
  state_text text NOT NULL CHECK (length(trim(state_text)) > 0),
  created_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_case_state_history_case
    FOREIGN KEY (workspace_id, case_id)
    REFERENCES public.cases(workspace_id, id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_case_state_history_case
  ON public.case_state_history (workspace_id, case_id, created_at DESC);

-- 2. Backfill historical state updates from existing timeline_events
INSERT INTO public.case_state_history (workspace_id, case_id, state_text, created_at)
SELECT
  te.workspace_id,
  te.case_id,
  trim(te.description),
  te.created_at
FROM public.timeline_events te
JOIN public.cases c
  ON c.workspace_id = te.workspace_id
 AND c.id = te.case_id
WHERE te.event_type = 'case'
  AND te.case_id IS NOT NULL
  AND te.title LIKE 'Оновлено стан справи%'
  AND length(trim(COALESCE(te.description, ''))) > 0
  AND NOT EXISTS (
    SELECT 1
    FROM public.case_state_history h
    WHERE h.workspace_id = te.workspace_id
      AND h.case_id = te.case_id
      AND h.created_at = te.created_at
      AND h.state_text = trim(te.description)
  );

-- Ensure every case with a non-empty current public_case_state has at least its current state recorded
INSERT INTO public.case_state_history (workspace_id, case_id, state_text, created_at)
SELECT
  c.workspace_id,
  c.id,
  trim(c.public_case_state),
  COALESCE(c.public_state_updated_at, c.created_at)
FROM public.cases c
WHERE length(trim(COALESCE(c.public_case_state, ''))) > 0
  AND NOT EXISTS (
    SELECT 1
    FROM public.case_state_history h
    WHERE h.workspace_id = c.workspace_id
      AND h.case_id = c.id
      AND h.state_text = trim(c.public_case_state)
  );

-- 3. Automatic trigger on cases INSERT / UPDATE of public_case_state
CREATE OR REPLACE FUNCTION public.log_case_state_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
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

DROP TRIGGER IF EXISTS trg_cases_log_state_history ON public.cases;
CREATE TRIGGER trg_cases_log_state_history
  AFTER INSERT OR UPDATE OF public_case_state ON public.cases
  FOR EACH ROW
  EXECUTE FUNCTION public.log_case_state_history();

-- 4. Enable Row Level Security (strict multi-tenant isolation)
ALTER TABLE public.case_state_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS case_state_history_select_lawyer ON public.case_state_history;
CREATE POLICY case_state_history_select_lawyer ON public.case_state_history
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

DROP POLICY IF EXISTS case_state_history_select_client ON public.case_state_history;
CREATE POLICY case_state_history_select_client ON public.case_state_history
  FOR SELECT TO authenticated
  USING (public.is_client_case_owner(workspace_id, case_id));

DROP POLICY IF EXISTS case_state_history_insert_lawyer ON public.case_state_history;
CREATE POLICY case_state_history_insert_lawyer ON public.case_state_history
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

-- 5. Add table to Supabase Realtime publication (idempotent)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.case_state_history;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END;
$$;
