-- ============================================================================
-- Migration 0013: Custom Service Categories
-- ============================================================================
-- Allows lawyers to add custom service categories by converting
-- `services_catalog.category` from the fixed `service_category` enum to `text`.
-- Existing enum values ('litigation', 'consultations', 'documents',
-- 'investigative') remain valid and are mapped in the client application.
-- ============================================================================

ALTER TABLE public.services_catalog
  ALTER COLUMN category TYPE text USING category::text;

ALTER TABLE public.services_catalog
  DROP CONSTRAINT IF EXISTS chk_services_catalog_category_nonempty;

ALTER TABLE public.services_catalog
  ADD CONSTRAINT chk_services_catalog_category_nonempty
  CHECK (length(trim(category)) > 0);
