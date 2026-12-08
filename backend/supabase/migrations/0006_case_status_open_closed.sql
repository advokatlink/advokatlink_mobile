-- ============================================================================
-- Migration 0006: Simplify case_status enum to ('open', 'closed')
-- ============================================================================
-- Cases now have only two statuses:
--   - 'open'   (UI: "Відкрита")  — active cases shown in the main cases list
--   - 'closed' (UI: "Закрита")   — archived cases loaded on demand
--
-- Existing rows are migrated safely:
--   'completed'          -> 'closed'
--   'active', 'suspended' -> 'open'
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'case_status'
      AND e.enumlabel IN ('active', 'suspended', 'completed')
  ) THEN
    CREATE TYPE public.case_status_new AS ENUM ('open', 'closed');

    ALTER TABLE public.cases
      ALTER COLUMN status DROP DEFAULT;

    ALTER TABLE public.cases
      ALTER COLUMN status TYPE public.case_status_new
      USING (
        CASE status::text
          WHEN 'completed' THEN 'closed'::public.case_status_new
          ELSE 'open'::public.case_status_new
        END
      );

    DROP TYPE public.case_status;
    ALTER TYPE public.case_status_new RENAME TO case_status;

    ALTER TABLE public.cases
      ALTER COLUMN status SET DEFAULT 'open'::public.case_status;
  END IF;
END $$;

-- Optimize on-demand archive & active list queries ordered by created_at DESC
CREATE INDEX IF NOT EXISTS idx_cases_workspace_status_created
  ON public.cases (workspace_id, status, created_at DESC)
  WHERE is_active = true;
