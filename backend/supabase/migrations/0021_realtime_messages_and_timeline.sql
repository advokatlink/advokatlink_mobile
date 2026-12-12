-- ============================================================================
-- Migration 0021: Enable Supabase Realtime for messages and timeline_events
-- ============================================================================
-- The mobile client subscribes to postgres_changes on `public.messages` and
-- `public.timeline_events`, which require those tables to be members of the
-- `supabase_realtime` publication.

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END;
$$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.timeline_events;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END;
$$;
