-- ============================================================================
-- Migration 0018: Track partial payment amount on `public.invoices`
-- ============================================================================

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS paid_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0);
