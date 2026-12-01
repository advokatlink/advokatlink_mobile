-- ============================================================================
-- Migration 0001: Initial Multi-Tenant Schema for "My Lawyer" («Мій адвокат»)
-- ============================================================================
-- Architecture guarantees:
--   1. Strict workspace isolation via workspace_members + composite foreign keys
--      (workspace_id, client_id) and (workspace_id, case_id).
--   2. Attorney-client privilege: private lawyer notes live in `case_notes`
--      (separate table from client-visible `cases`).
--   3. Soft delete everywhere (`is_active`, `deleted_at`).
--   4. No binary document storage — Google Drive links only.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Enum Types
-- ----------------------------------------------------------------------------

CREATE TYPE public.workspace_role AS ENUM ('lawyer', 'client');
CREATE TYPE public.invite_status AS ENUM ('pending', 'accepted', 'revoked', 'expired');

CREATE TYPE public.case_type AS ENUM ('civil', 'commercial', 'criminal', 'administrative');
CREATE TYPE public.case_status AS ENUM ('active', 'suspended', 'completed');

CREATE TYPE public.hearing_format AS ENUM ('in_person', 'video_conference');
CREATE TYPE public.hearing_status AS ENUM ('scheduled', 'completed', 'postponed', 'cancelled');

CREATE TYPE public.task_priority AS ENUM ('low', 'normal', 'high');
CREATE TYPE public.task_visibility AS ENUM ('internal', 'client');
CREATE TYPE public.task_status AS ENUM ('pending_approval', 'todo', 'in_progress', 'done', 'rejected');

CREATE TYPE public.service_category AS ENUM ('litigation', 'consultations', 'documents', 'investigative');
CREATE TYPE public.proposal_status AS ENUM ('draft', 'sent', 'accepted', 'declined');
CREATE TYPE public.invoice_status AS ENUM ('draft', 'issued', 'paid', 'partially_paid', 'overdue', 'cancelled');
CREATE TYPE public.timeline_event_type AS ENUM ('case', 'hearing', 'invoice', 'task', 'message', 'system');

-- ----------------------------------------------------------------------------
-- 2. Core Identity, Workspaces, Memberships & Invites
-- ----------------------------------------------------------------------------

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  email text NOT NULL,
  full_name text NOT NULL,
  phone text,
  is_super_admin boolean NOT NULL DEFAULT false,
  certificate_number text,
  certificate_date text,
  certificate_issued_by text,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_profiles_email_lower ON public.profiles (lower(email));

CREATE TABLE public.workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  title text NOT NULL DEFAULT 'Адвокат',
  contact_phone text,
  default_iban text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_workspaces_owner ON public.workspaces (owner_id);

CREATE TABLE public.workspace_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  role public.workspace_role NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  invited_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  joined_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_workspace_members_workspace_user UNIQUE (workspace_id, user_id)
);

CREATE INDEX idx_workspace_members_user ON public.workspace_members (user_id) WHERE is_active = true;
CREATE INDEX idx_workspace_members_workspace_role ON public.workspace_members (workspace_id, role) WHERE is_active = true;

CREATE TABLE public.workspace_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE RESTRICT,
  invited_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  invite_code text NOT NULL UNIQUE,
  client_email text NOT NULL,
  client_name text NOT NULL,
  client_phone text,
  status public.invite_status NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_workspace_invites_inviter
    FOREIGN KEY (workspace_id, invited_by) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT
);

CREATE INDEX idx_workspace_invites_workspace_status ON public.workspace_invites (workspace_id, status);
CREATE INDEX idx_workspace_invites_email_lower ON public.workspace_invites (lower(client_email)) WHERE status = 'pending';

CREATE TABLE public.device_push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  expo_push_token text NOT NULL UNIQUE,
  platform text NOT NULL CHECK (platform IN ('ios', 'android')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_device_push_tokens_user_active ON public.device_push_tokens (user_id) WHERE is_active = true;

-- ----------------------------------------------------------------------------
-- 3. Domain Tables (Strictly Scoped to workspace_id via Composite FKs)
-- ----------------------------------------------------------------------------

CREATE TABLE public.cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE RESTRICT,
  client_id uuid NOT NULL,
  case_number text NOT NULL,
  title text NOT NULL,
  description text,
  case_type public.case_type NOT NULL DEFAULT 'civil',
  status public.case_status NOT NULL DEFAULT 'active',
  public_case_state text NOT NULL DEFAULT '',
  public_state_updated_at timestamptz NOT NULL DEFAULT now(),
  google_drive_folder_url text,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_cases_workspace_id UNIQUE (workspace_id, id),
  CONSTRAINT fk_cases_client_member
    FOREIGN KEY (workspace_id, client_id) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_cases_drive_url
    CHECK (google_drive_folder_url IS NULL OR google_drive_folder_url = '' OR google_drive_folder_url ~* '^https://')
);

CREATE INDEX idx_cases_workspace_client ON public.cases (workspace_id, client_id) WHERE is_active = true;
CREATE INDEX idx_cases_workspace_status ON public.cases (workspace_id, status) WHERE is_active = true;

-- Private lawyer notes — separate table so clients can NEVER read them via RLS
CREATE TABLE public.case_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  case_id uuid NOT NULL,
  author_id uuid NOT NULL,
  content text NOT NULL CHECK (length(trim(content)) > 0),
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_case_notes_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT,
  CONSTRAINT fk_case_notes_author
    FOREIGN KEY (workspace_id, author_id) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT
);

CREATE INDEX idx_case_notes_case ON public.case_notes (workspace_id, case_id, created_at DESC) WHERE is_active = true;

CREATE TABLE public.case_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  case_id uuid NOT NULL,
  title text NOT NULL,
  doc_type text NOT NULL,
  drive_url text NOT NULL CHECK (drive_url ~* '^https://'),
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_case_documents_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_case_documents_case ON public.case_documents (workspace_id, case_id) WHERE is_active = true;

CREATE TABLE public.hearings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  case_id uuid NOT NULL,
  hearing_type text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  court_name text NOT NULL,
  court_address text,
  courtroom text,
  judge text,
  format public.hearing_format NOT NULL DEFAULT 'in_person',
  video_conference_url text,
  status public.hearing_status NOT NULL DEFAULT 'scheduled',
  note text,
  reminder_sent_24h boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_hearings_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT,
  CONSTRAINT chk_hearings_vkz_url
    CHECK (video_conference_url IS NULL OR video_conference_url = '' OR video_conference_url ~* '^https://')
);

CREATE INDEX idx_hearings_case_starts ON public.hearings (workspace_id, case_id, starts_at) WHERE is_active = true;
CREATE INDEX idx_hearings_upcoming_reminders ON public.hearings (starts_at)
  WHERE is_active = true AND status = 'scheduled' AND reminder_sent_24h = false;

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  case_id uuid,
  client_id uuid NOT NULL,
  title text NOT NULL CHECK (length(trim(title)) > 0),
  description text,
  due_date timestamptz,
  priority public.task_priority NOT NULL DEFAULT 'normal',
  visibility public.task_visibility NOT NULL DEFAULT 'client',
  status public.task_status NOT NULL DEFAULT 'todo',
  proposed_by_client boolean NOT NULL DEFAULT false,
  reminder_sent boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_tasks_client_member
    FOREIGN KEY (workspace_id, client_id) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_tasks_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_tasks_workspace_client ON public.tasks (workspace_id, client_id, status) WHERE is_active = true;
CREATE INDEX idx_tasks_due_reminders ON public.tasks (due_date)
  WHERE is_active = true AND status IN ('todo', 'in_progress') AND reminder_sent = false AND due_date IS NOT NULL;

CREATE TABLE public.services_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE RESTRICT,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category public.service_category NOT NULL,
  subcategory text,
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  price_note text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_services_catalog_workspace ON public.services_catalog (workspace_id, category, sort_order) WHERE is_active = true;

CREATE TABLE public.proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL,
  case_id uuid,
  title text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  terms text,
  status public.proposal_status NOT NULL DEFAULT 'draft',
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_proposals_client_member
    FOREIGN KEY (workspace_id, client_id) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_proposals_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_proposals_workspace_client ON public.proposals (workspace_id, client_id) WHERE is_active = true;

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL,
  case_id uuid,
  invoice_number text NOT NULL,
  service_title text NOT NULL,
  description text,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  issued_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  payment_link text,
  iban_details text,
  status public.invoice_status NOT NULL DEFAULT 'draft',
  paid_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_invoices_workspace_number UNIQUE (workspace_id, invoice_number),
  CONSTRAINT fk_invoices_client_member
    FOREIGN KEY (workspace_id, client_id) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_invoices_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT,
  CONSTRAINT chk_invoices_payment_link
    CHECK (payment_link IS NULL OR payment_link = '' OR payment_link ~* '^https://')
);

CREATE INDEX idx_invoices_workspace_client ON public.invoices (workspace_id, client_id, status) WHERE is_active = true;

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL,
  case_id uuid,
  sender_id uuid NOT NULL,
  body text NOT NULL CHECK (length(trim(body)) > 0),
  read_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_messages_client_member
    FOREIGN KEY (workspace_id, client_id) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_messages_sender_member
    FOREIGN KEY (workspace_id, sender_id) REFERENCES public.workspace_members(workspace_id, user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_messages_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_messages_dialog_created ON public.messages (workspace_id, client_id, created_at DESC) WHERE is_active = true;
CREATE INDEX idx_messages_unread ON public.messages (workspace_id, client_id) WHERE read_at IS NULL AND is_active = true;

CREATE TABLE public.timeline_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE RESTRICT,
  client_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  case_id uuid,
  event_type public.timeline_event_type NOT NULL,
  title text NOT NULL,
  description text,
  lawyer_only boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_timeline_case
    FOREIGN KEY (workspace_id, case_id) REFERENCES public.cases(workspace_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_timeline_workspace_created ON public.timeline_events (workspace_id, created_at DESC);
CREATE INDEX idx_timeline_workspace_client_created ON public.timeline_events (workspace_id, client_id, created_at DESC);
