-- ============================================================================
-- Migration 0009: Private Lawyer-Only Labels for Client Accounts
-- ============================================================================
-- Stores an optional private label/caption that a lawyer can attach to a
-- client account within their workspace.
--
-- Security guarantee:
--   Lives in a dedicated table (`public.client_private_labels`) with strict
--   lawyer-only RLS policies (`public.is_workspace_lawyer(workspace_id)`).
--   Clients, super_admins, and other workspaces have ZERO access (SELECT/INSERT/
--   UPDATE/DELETE) at the database level.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.client_private_labels (
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL,
  private_label text NOT NULL CHECK (length(trim(private_label)) > 0 AND length(private_label) <= 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, client_id),
  CONSTRAINT fk_client_private_labels_member
    FOREIGN KEY (workspace_id, client_id)
    REFERENCES public.workspace_members(workspace_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_client_private_labels_workspace
  ON public.client_private_labels (workspace_id);

DROP TRIGGER IF EXISTS trg_client_private_labels_updated_at ON public.client_private_labels;
CREATE TRIGGER trg_client_private_labels_updated_at
  BEFORE UPDATE ON public.client_private_labels
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.client_private_labels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS client_private_labels_select_lawyer ON public.client_private_labels;
CREATE POLICY client_private_labels_select_lawyer ON public.client_private_labels
  FOR SELECT TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));

DROP POLICY IF EXISTS client_private_labels_insert_lawyer ON public.client_private_labels;
CREATE POLICY client_private_labels_insert_lawyer ON public.client_private_labels
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

DROP POLICY IF EXISTS client_private_labels_update_lawyer ON public.client_private_labels;
CREATE POLICY client_private_labels_update_lawyer ON public.client_private_labels
  FOR UPDATE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id))
  WITH CHECK (public.is_workspace_lawyer(workspace_id));

DROP POLICY IF EXISTS client_private_labels_delete_lawyer ON public.client_private_labels;
CREATE POLICY client_private_labels_delete_lawyer ON public.client_private_labels
  FOR DELETE TO authenticated
  USING (public.is_workspace_lawyer(workspace_id));
