-- ============================================================================
-- Migration 0028: Lightweight keep_alive() RPC for Scheduled Activity Pings
-- ============================================================================
-- Supabase Free Tier pauses projects after 7 days of inactivity. This minimal
-- RPC executes a real Postgres query (`SELECT pg_catalog.now()`) callable via
-- PostgREST with the public publishable key (`anon` role), leaking zero user
-- or business data and requiring no service_role secret in external cron jobs.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.keep_alive()
RETURNS timestamptz
LANGUAGE sql
VOLATILE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT pg_catalog.now();
$$;

REVOKE ALL ON FUNCTION public.keep_alive() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.keep_alive() TO anon, authenticated, service_role;
