-- ============================================================================
-- Migration 0011: Backfill existing note timeline events from 'task' to 'note'
-- ============================================================================
-- Separated from 0010 because PostgreSQL requires newly added enum values
-- to be committed before being used in DML statements.
-- ============================================================================

UPDATE public.timeline_events
SET event_type = 'note'
WHERE event_type = 'task'
  AND lawyer_only = true
  AND title LIKE 'Додано внутрішню нотатку%';
