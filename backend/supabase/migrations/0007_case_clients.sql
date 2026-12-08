-- ============================================================================
-- Migration 0007: Support Multiple Clients per Case (`public.case_clients`)
-- ============================================================================
-- Keeps `public.cases.client_id` as the primary client for backwards
-- compatibility with existing triggers, queries, and foreign keys, while
-- adding `public.case_clients` for N-to-N case <-> client relationships.
-- ============================================================================

-- 1. Join table: case_clients
CREATE TABLE IF NOT EXISTS public.case_clients (
  workspace_id uuid NOT NULL,
  case_id uuid NOT NULL,
  client_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (case_id, client_id),
  CONSTRAINT fk_case_clients_case
    FOREIGN KEY (workspace_id, case_id)
    REFERENCES public.cases(workspace_id, id)
    ON DELETE CASCADE,
  CONSTRAINT fk_case_clients_member
    FOREIGN KEY (workspace_id, client_id)
    REFERENCES public.workspace_members(workspace_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_case_clients_workspace_client
  ON public.case_clients (workspace_id, client_id);

CREATE INDEX IF NOT EXISTS idx_case_clients_workspace_case
  ON public.case_clients (workspace_id, case_id);

-- 2. Backfill existing cases into case_clients
INSERT INTO public.case_clients (workspace_id, case_id, client_id)
SELECT workspace_id, id, client_id
FROM public.cases
ON CONFLICT (case_id, client_id) DO NOTHING;

-- 3. Keep primary cases.client_id synced into case_clients automatically
CREATE OR REPLACE FUNCTION public.sync_primary_case_client()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.case_clients (workspace_id, case_id, client_id)
  VALUES (NEW.workspace_id, NEW.id, NEW.client_id)
  ON CONFLICT (case_id, client_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cases_sync_primary_client ON public.cases;
CREATE TRIGGER trg_cases_sync_primary_client
  AFTER INSERT OR UPDATE OF client_id ON public.cases
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_primary_case_client();

-- 4. Enable RLS on case_clients
ALTER TABLE public.case_clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS case_clients_select_lawyer ON public.case_clients;
CREATE POLICY case_clients_select_lawyer ON public.case_clients
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

DROP POLICY IF EXISTS case_clients_select_client ON public.case_clients;
CREATE POLICY case_clients_select_client ON public.case_clients
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND client_id = auth.uid()
  );

DROP POLICY IF EXISTS case_clients_insert_lawyer ON public.case_clients;
CREATE POLICY case_clients_insert_lawyer ON public.case_clients
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

DROP POLICY IF EXISTS case_clients_delete_lawyer ON public.case_clients;
CREATE POLICY case_clients_delete_lawyer ON public.case_clients
  FOR DELETE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

-- 5. Update is_client_case_owner() so EVERY attached client has case access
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
        AND c.is_active = true
        AND (
          c.client_id = auth.uid()
          OR EXISTS (
            SELECT 1
            FROM public.case_clients cc
            WHERE cc.workspace_id = c.workspace_id
              AND cc.case_id = c.id
              AND cc.client_id = auth.uid()
          )
        )
    );
$$;

-- 6. Update cases_select_client RLS policy to include co-clients from case_clients
DROP POLICY IF EXISTS cases_select_client ON public.cases;
CREATE POLICY cases_select_client ON public.cases
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND is_active = true
    AND (
      client_id = auth.uid()
      OR EXISTS (
        SELECT 1
        FROM public.case_clients cc
        WHERE cc.workspace_id = cases.workspace_id
          AND cc.case_id = cases.id
          AND cc.client_id = auth.uid()
      )
    )
  );

-- 7. Allow co-clients to see client-visible tasks attached to their shared cases
DROP POLICY IF EXISTS tasks_select_client ON public.tasks;
CREATE POLICY tasks_select_client ON public.tasks
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_client(workspace_id)
    AND visibility = 'client'
    AND is_active = true
    AND (
      client_id = auth.uid()
      OR (case_id IS NOT NULL AND public.is_client_case_owner(workspace_id, case_id))
    )
  );
