-- ============================================================================
-- Migration 0026: System Administrator Role (`is_system_admin`)
-- ============================================================================
-- Guarantees:
--   1. `is_system_admin` has full administrative access (including all RLS
--      permissions of `is_super_admin`) plus exclusive ability to revoke
--      administrator rights via Edge Functions.
--   2. System administrators are hidden from all other users in the system:
--      `can_view_profile` only allows viewing a system admin's profile when
--      it is the user's own profile (`auth.uid()`).
--   3. `is_system_admin` cannot be modified via client REST API (`authenticated`).
-- ============================================================================

-- 1. Add column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_system_admin boolean NOT NULL DEFAULT false;

-- 2. System admin helper
CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_system_admin = true
      AND p.is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_system_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_system_admin() TO authenticated;

-- 3. Treat system admins as having full admin RLS privileges as well
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (p.is_super_admin = true OR p.is_system_admin = true)
      AND p.is_active = true
  );
$$;

-- 4. Hide system administrators from everyone except themselves
CREATE OR REPLACE FUNCTION public.can_view_profile(p_target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    -- Own profile (including system admin viewing their own profile)
    p_target_user_id = auth.uid()
    OR (
      -- Never expose system administrator profiles to any other user
      NOT EXISTS (
        SELECT 1
        FROM public.profiles p_sys
        WHERE p_sys.id = p_target_user_id
          AND p_sys.is_system_admin = true
      )
      AND (
        -- Lawyer can view profiles of all members (including blocked clients) in their active workspace
        EXISTS (
          SELECT 1
          FROM public.workspace_members wm_me
          JOIN public.workspaces w ON w.id = wm_me.workspace_id
          JOIN public.profiles p_me ON p_me.id = wm_me.user_id
          JOIN public.workspace_members wm_target ON wm_target.workspace_id = wm_me.workspace_id
          WHERE wm_me.user_id = auth.uid()
            AND wm_me.role = 'lawyer'
            AND wm_me.is_active = true
            AND w.is_active = true
            AND p_me.is_active = true
            AND wm_target.user_id = p_target_user_id
        )
        -- Client can view ONLY their lawyer's profile in their active workspace (never other clients)
        OR EXISTS (
          SELECT 1
          FROM public.workspace_members wm_me
          JOIN public.workspaces w ON w.id = wm_me.workspace_id
          JOIN public.profiles p_me ON p_me.id = wm_me.user_id
          JOIN public.workspace_members wm_lawyer ON wm_lawyer.workspace_id = wm_me.workspace_id
          WHERE wm_me.user_id = auth.uid()
            AND wm_me.role = 'client'
            AND wm_me.is_active = true
            AND w.is_active = true
            AND p_me.is_active = true
            AND wm_lawyer.user_id = p_target_user_id
            AND wm_lawyer.role = 'lawyer'
            AND wm_lawyer.is_active = true
        )
        -- Administrators & System Administrators can view all non-system-admin profiles
        OR public.is_super_admin()
      )
    );
$$;

-- 5. Guard is_system_admin from direct client REST tampering
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    IF NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin THEN
      RAISE EXCEPTION 'Cannot modify is_super_admin via client API';
    END IF;
    IF NEW.is_system_admin IS DISTINCT FROM OLD.is_system_admin THEN
      RAISE EXCEPTION 'Cannot modify is_system_admin via client API';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      RAISE EXCEPTION 'Use dedicated Edge Function to deactivate or delete account';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Email changes must go through Supabase Auth';
    END IF;
    IF NEW.needs_password_setup IS DISTINCT FROM OLD.needs_password_setup THEN
      RAISE EXCEPTION 'Use complete-onboarding Edge Function to finish password setup';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
