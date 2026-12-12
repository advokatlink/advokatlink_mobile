-- ============================================================================
-- Migration 0017: Workspace Bank Templates (`public.workspace_bank_templates`)
-- ============================================================================
-- Stores reusable banking / IBAN payment templates per workspace so lawyers
-- can manage them in Settings and auto-fill them when creating client invoices.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.workspace_bank_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  recipient text NOT NULL DEFAULT '',
  edrpou text,
  bank_name text,
  iban text NOT NULL CHECK (length(trim(iban)) > 0),
  payment_purpose text,
  payment_link text,
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_workspace_bank_templates_lookup
  ON public.workspace_bank_templates (workspace_id, is_active, is_default DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_workspace_bank_templates_updated_at ON public.workspace_bank_templates;
CREATE TRIGGER trg_workspace_bank_templates_updated_at
  BEFORE UPDATE ON public.workspace_bank_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.workspace_bank_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workspace_bank_templates_select ON public.workspace_bank_templates;
CREATE POLICY workspace_bank_templates_select
  ON public.workspace_bank_templates
  FOR SELECT TO authenticated
  USING (
    public.is_workspace_lawyer(workspace_id)
    AND is_active = true
  );

DROP POLICY IF EXISTS workspace_bank_templates_insert ON public.workspace_bank_templates;
CREATE POLICY workspace_bank_templates_insert
  ON public.workspace_bank_templates
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

DROP POLICY IF EXISTS workspace_bank_templates_update ON public.workspace_bank_templates;
CREATE POLICY workspace_bank_templates_update
  ON public.workspace_bank_templates
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));
