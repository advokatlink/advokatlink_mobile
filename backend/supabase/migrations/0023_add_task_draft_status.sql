-- ============================================================================
-- Migration 0023: Add 'draft' value to public.task_status enum
-- ============================================================================
-- Kept in its own migration so PostgreSQL commits the new enum value before
-- RLS policies and triggers reference 'draft' in migration 0024.
-- ============================================================================

ALTER TYPE public.task_status ADD VALUE IF NOT EXISTS 'draft' BEFORE 'pending_approval';
