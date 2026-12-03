-- ============================================================================
-- Migration 0004: First-Login Onboarding (OTP -> Password -> Biometrics)
--                 & Super Admin Web Panel Metadata Access
-- ============================================================================

-- 1. Add 'approved' status to invite_status enum
ALTER TYPE public.invite_status ADD VALUE IF NOT EXISTS 'approved';

-- 2. Track whether user still needs to set their permanent password after OTP invite
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS needs_password_setup boolean NOT NULL DEFAULT false;

-- 3. Track per-workspace member onboarding status ('pending' -> 'approved')
ALTER TABLE public.workspace_members
  ADD COLUMN IF NOT EXISTS onboarding_status text NOT NULL DEFAULT 'approved'
  CHECK (onboarding_status IN ('pending', 'approved'));

-- 4. Allow workspace_invites to represent BOTH lawyer (super_admin) and client invites
ALTER TABLE public.workspace_invites
  ADD COLUMN IF NOT EXISTS role public.workspace_role NOT NULL DEFAULT 'client';

ALTER TABLE public.workspace_invites
  DROP CONSTRAINT IF EXISTS fk_workspace_invites_inviter;

-- 5. Allow super_admin to view all user profiles & invite metadata in Admin Web
--    (STILL ZERO access to cases, case_notes, messages, invoices, tasks, hearings)
CREATE OR REPLACE FUNCTION public.can_view_profile(p_target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    -- Own profile
    p_target_user_id = auth.uid()
    -- Lawyer can view profiles of all members (including blocked clients) in their active workspace
    OR EXISTS (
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
    -- Super admin can view user metadata for workspace & user management
    OR public.is_super_admin();
$$;

CREATE POLICY workspace_invites_select_super_admin ON public.workspace_invites
  FOR SELECT TO authenticated
  USING (public.is_super_admin());

-- 6. Guard needs_password_setup from direct client REST tampering
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    IF NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin THEN
      RAISE EXCEPTION 'Cannot modify is_super_admin via client API';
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
