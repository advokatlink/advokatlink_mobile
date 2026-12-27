-- ============================================================================
-- Migration 0027: Explicit Data API Grants for `authenticated` & `service_role`
-- ============================================================================
-- New Supabase projects no longer auto-grant privileges on newly created
-- `public` tables to `authenticated` / `anon`. All 20 tables in `public` have
-- Row Level Security (RLS) enabled; this migration grants table and sequence
-- privileges to `authenticated` (with `password_reset_tokens` kept strictly
-- `service_role`-only) and sets default privileges for future migrations.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Keep password_reset_tokens accessible only to service_role (Edge Functions)
REVOKE ALL ON TABLE public.password_reset_tokens FROM anon, authenticated;

-- Ensure future tables/sequences created by migrations also get proper grants
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;
