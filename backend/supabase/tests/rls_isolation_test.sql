-- ============================================================================
-- Multi-Tenant RLS Isolation & Security Verification Suite
-- ============================================================================
-- Run against a seeded local or staging database:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f backend/supabase/tests/rls_isolation_test.sql
--
-- Everything runs inside a transaction and rolls back cleanly.
-- ============================================================================

DO $$
DECLARE
  v_admin_id      uuid := '00000000-0000-0000-0000-000000000001';
  v_lawyer_a_id   uuid := '00000000-0000-0000-0000-000000000010';
  v_client_a1_id  uuid := '00000000-0000-0000-0000-000000000011';
  v_lawyer_b_id   uuid := '00000000-0000-0000-0000-000000000020';
  v_client_b1_id  uuid := '00000000-0000-0000-0000-000000000021';

  v_ws_a_id       uuid := '10000000-0000-0000-0000-000000000001';
  v_ws_b_id       uuid := '10000000-0000-0000-0000-000000000002';
  v_case_a1_id    uuid := '20000000-0000-0000-0000-000000000001';

  v_count         integer;
  v_failed        boolean;
BEGIN
  BEGIN
  -- ==========================================================================
  -- TEST 1: Lawyer A sees ONLY Workspace A, ZERO rows from Workspace B
  -- ==========================================================================
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_lawyer_a_id::text, true);

  SELECT count(*) INTO v_count FROM public.cases;
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL [Lawyer A cases]: expected 2, got %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.cases WHERE workspace_id = v_ws_b_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [Lawyer A cross-tenant leak]: saw % Workspace B cases', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.case_notes;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [Lawyer A case_notes]: expected 1, got %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.messages;
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL [Lawyer A messages]: expected 2, got %', v_count;
  END IF;

  -- ==========================================================================
  -- TEST 2: Lawyer B sees ONLY Workspace B, ZERO rows from Workspace A
  -- ==========================================================================
  PERFORM set_config('request.jwt.claim.sub', v_lawyer_b_id::text, true);

  SELECT count(*) INTO v_count FROM public.cases;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [Lawyer B cases]: expected 1, got %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.workspace_invites;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [Lawyer B invites leak]: expected 0, got %', v_count;
  END IF;

  -- ==========================================================================
  -- TEST 3: Client A1 — strict attorney-client privilege & own-data-only
  -- ==========================================================================
  PERFORM set_config('request.jwt.claim.sub', v_client_a1_id::text, true);

  -- Only own case (1), not Client A2's case or Workspace B's case
  SELECT count(*) INTO v_count FROM public.cases;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [Client A1 cases]: expected 1, got %', v_count;
  END IF;

  -- ZERO private lawyer notes
  SELECT count(*) INTO v_count FROM public.case_notes;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [Client A1 case_notes leak]: saw % private notes!', v_count;
  END IF;

  -- ZERO draft invoices (only 1 issued invoice)
  SELECT count(*) INTO v_count FROM public.invoices;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [Client A1 invoices]: expected 1 (no drafts), got %', v_count;
  END IF;

  -- ZERO internal tasks (only 2 client-visible tasks)
  SELECT count(*) INTO v_count FROM public.tasks;
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL [Client A1 tasks]: expected 2 (no internal), got %', v_count;
  END IF;

  -- ZERO lawyer_only timeline events
  SELECT count(*) INTO v_count FROM public.timeline_events WHERE lawyer_only = true;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [Client A1 timeline leak]: saw % lawyer_only events', v_count;
  END IF;

  -- Client A1 CAN propose a task
  INSERT INTO public.tasks (workspace_id, case_id, client_id, title, visibility, status, proposed_by_client)
  VALUES (v_ws_a_id, v_case_a1_id, v_client_a1_id, 'Передати оригінал квитанції', 'client', 'pending_approval', true);

  -- Client A1 CANNOT insert an already-approved task
  v_failed := false;
  BEGIN
    INSERT INTO public.tasks (workspace_id, case_id, client_id, title, visibility, status, proposed_by_client)
    VALUES (v_ws_a_id, v_case_a1_id, v_client_a1_id, 'Спроба обходу', 'client', 'in_progress', false);
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL [Client A1 task bypass]: client inserted non-pending task!';
  END IF;

  -- Client A1 CANNOT escalate to super_admin
  v_failed := false;
  BEGIN
    UPDATE public.profiles SET is_super_admin = true WHERE id = v_client_a1_id;
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL [Privilege escalation]: client modified is_super_admin!';
  END IF;

  -- ==========================================================================
  -- TEST 4: super_admin sees workspaces, ZERO access to private legal data
  -- ==========================================================================
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);

  SELECT count(*) INTO v_count FROM public.workspaces;
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL [super_admin workspaces]: expected 2, got %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.cases;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [super_admin cases leak]: expected 0, got %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.case_notes;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [super_admin case_notes leak]: expected 0, got %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.messages;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [super_admin messages leak]: expected 0, got %', v_count;
  END IF;

  -- ==========================================================================
  -- TEST 5: Composite FK blocks cross-workspace client attachment even as DB owner
  -- ==========================================================================
  RESET ROLE;
  v_failed := false;
  BEGIN
    INSERT INTO public.cases (workspace_id, client_id, case_number, title)
    VALUES (v_ws_a_id, v_client_b1_id, 'CROSS-TENANT-999', 'Should fail FK');
  EXCEPTION WHEN foreign_key_violation THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL [Composite FK]: allowed attaching Workspace B client to Workspace A case!';
  END IF;

  RAISE EXCEPTION 'TESTS_PASSED_ROLLBACK';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'TESTS_PASSED_ROLLBACK' THEN
      RAISE;
    END IF;
  END;

  RAISE NOTICE 'ALL MULTI-TENANT RLS & ISOLATION TESTS PASSED!';
END $$;
