-- ============================================================================
-- Seed Data for Local Dev & Multi-Tenant Isolation Testing
-- ============================================================================
-- Creates:
--   - 1 super_admin: admin@mylawyer.local (password: TestPass123!)
--   - Workspace A: lawyer1@mylawyer.local + 2 clients (kovalenko, melnyk) + 1 pending invite
--   - Workspace B: lawyer2@mylawyer.local + 1 client (client.b)
-- Password for all seeded users in local dev: TestPass123!
-- ============================================================================

DO $$
DECLARE
  v_admin_id      uuid := '00000000-0000-0000-0000-000000000001';
  v_lawyer_a_id   uuid := '00000000-0000-0000-0000-000000000010';
  v_client_a1_id  uuid := '00000000-0000-0000-0000-000000000011';
  v_client_a2_id  uuid := '00000000-0000-0000-0000-000000000012';
  v_lawyer_b_id   uuid := '00000000-0000-0000-0000-000000000020';
  v_client_b1_id  uuid := '00000000-0000-0000-0000-000000000021';

  v_ws_a_id       uuid := '10000000-0000-0000-0000-000000000001';
  v_ws_b_id       uuid := '10000000-0000-0000-0000-000000000002';

  v_case_a1_id    uuid := '20000000-0000-0000-0000-000000000001';
  v_case_a2_id    uuid := '20000000-0000-0000-0000-000000000002';
  v_case_b1_id    uuid := '20000000-0000-0000-0000-000000000003';

  v_pass_hash     text := crypt('TestPass123!', gen_salt('bf'));
BEGIN
  -- 1. Auth users (GoTrue requires empty strings instead of NULL for token columns)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data
  ) VALUES
    (v_admin_id,     '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@mylawyer.local',    v_pass_hash, now(), '', '', '', '', now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (v_lawyer_a_id,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lawyer1@mylawyer.local',  v_pass_hash, now(), '', '', '', '', now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (v_client_a1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'o.kovalenko@example.com', v_pass_hash, now(), '', '', '', '', now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (v_client_a2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'melnyk@agrotrade.ua',     v_pass_hash, now(), '', '', '', '', now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (v_lawyer_b_id,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lawyer2@mylawyer.local',  v_pass_hash, now(), '', '', '', '', now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (v_client_b1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'client.b@example.com',    v_pass_hash, now(), '', '', '', '', now(), now(), '{"provider":"email","providers":["email"]}', '{}')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  )
  SELECT gen_random_uuid(), u.id, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', u.id::text, now(), now(), now()
  FROM auth.users u
  WHERE u.id IN (v_admin_id, v_lawyer_a_id, v_client_a1_id, v_client_a2_id, v_lawyer_b_id, v_client_b1_id)
  ON CONFLICT DO NOTHING;

  -- 2. Profiles
  INSERT INTO public.profiles (id, email, full_name, phone, is_super_admin, certificate_number, certificate_date, certificate_issued_by)
  VALUES
    (v_admin_id,     'admin@mylawyer.local',    'Глобальний Адміністратор', '+380500000001', true,  NULL, NULL, NULL),
    (v_lawyer_a_id,  'lawyer1@mylawyer.local',  'Адвокат Олена Петренко',   '+380501234567', false, '№ 004812', '15.04.2018', 'Рада адвокатів міста Києва'),
    (v_client_a1_id, 'o.kovalenko@example.com', 'Олександр Коваленко',      '+380679876543', false, NULL, NULL, NULL),
    (v_client_a2_id, 'melnyk@agrotrade.ua',     'ТОВ «АгроТрейд» (Мельник І.В.)', '+380503332211', false, NULL, NULL, NULL),
    (v_lawyer_b_id,  'lawyer2@mylawyer.local',  'Адвокат Ігор Шевченко',    '+380672223344', false, '№ 009145', '20.09.2020', 'Рада адвокатів Львівської області'),
    (v_client_b1_id, 'client.b@example.com',    'Марія Бондаренко',         '+380631112233', false, NULL, NULL, NULL)
  ON CONFLICT (id) DO NOTHING;

  -- 3. Workspaces (created by super_admin)
  INSERT INTO public.workspaces (id, owner_id, title, contact_phone, default_iban, created_by)
  VALUES
    (v_ws_a_id, v_lawyer_a_id, 'Адвокатський кабінет Олени Петренко', '+380501234567', 'UA683052990000026001234567890', v_admin_id),
    (v_ws_b_id, v_lawyer_b_id, 'Адвокатський кабінет Ігоря Шевченка', '+380672223344', 'UA113052990000026009876543210', v_admin_id)
  ON CONFLICT (id) DO NOTHING;

  -- 4. Workspace Members
  INSERT INTO public.workspace_members (workspace_id, user_id, role, invited_by)
  VALUES
    (v_ws_a_id, v_lawyer_a_id,  'lawyer', v_admin_id),
    (v_ws_a_id, v_client_a1_id, 'client', v_lawyer_a_id),
    (v_ws_a_id, v_client_a2_id, 'client', v_lawyer_a_id),
    (v_ws_b_id, v_lawyer_b_id,  'lawyer', v_admin_id),
    (v_ws_b_id, v_client_b1_id, 'client', v_lawyer_b_id)
  ON CONFLICT (workspace_id, user_id) DO NOTHING;

  -- 5. Pending Invite in Workspace A
  INSERT INTO public.workspace_invites (workspace_id, invited_by, invite_code, client_email, client_name, client_phone)
  VALUES
    (v_ws_a_id, v_lawyer_a_id, 'ML-TEST-2026', 'new.client@example.com', 'Новий Клієнт', '+380991112233')
  ON CONFLICT (invite_code) DO NOTHING;

  -- 6. Cases (Workspace A & Workspace B)
  INSERT INTO public.cases (id, workspace_id, client_id, case_number, title, case_type, status, public_case_state, google_drive_folder_url)
  VALUES
    (v_case_a1_id, v_ws_a_id, v_client_a1_id, '757/12842/26', 'Стягнення заборгованості за договором поставки', 'civil', 'active',
     'Отримано ухвалу суду про відкриття провадження, підготовлено та подано відзив на позовну заяву.',
     'https://drive.google.com/drive/folders/1aBcDeFgHiJkLmNoPqRsTuVwXyZ'),
    (v_case_a2_id, v_ws_a_id, v_client_a2_id, '910/3421/26', 'Визнання недійсним договору оренди нерухомого майна', 'commercial', 'active',
     'Справу призначено до розгляду по суті в Господарському суді м. Києва.',
     'https://drive.google.com/drive/folders/2bCdEfGhIjKlMnOpQrStUvWxYz'),
    (v_case_b1_id, v_ws_b_id, v_client_b1_id, '461/8821/26', 'Поділ спільного майна подружжя', 'civil', 'active',
     'Подано позовну заяву до Галицького районного суду м. Львова.',
     'https://drive.google.com/drive/folders/3cDeFgHiJkLmNoPqRsTuVwXyZa')
  ON CONFLICT (id) DO NOTHING;

  -- 7. Private Lawyer Notes (must NEVER be visible to clients or other lawyers)
  INSERT INTO public.case_notes (workspace_id, case_id, author_id, content)
  VALUES
    (v_ws_a_id, v_case_a1_id, v_lawyer_a_id, 'КОНФІДЕНЦІЙНО A1: Перевірити строки позовної давності по накладній від 12.03.2023.'),
    (v_ws_b_id, v_case_b1_id, v_lawyer_b_id, 'КОНФІДЕНЦІЙНО B1: Замовити незалежну оцінку нерухомості до наступного засідання.');

  -- 8. Case Documents (Google Drive links)
  INSERT INTO public.case_documents (workspace_id, case_id, title, doc_type, drive_url)
  VALUES
    (v_ws_a_id, v_case_a1_id, 'Позовна заява з додатками.pdf', 'Позов', 'https://drive.google.com/open?id=doc1'),
    (v_ws_b_id, v_case_b1_id, 'Позов про поділ майна.pdf', 'Позов', 'https://drive.google.com/open?id=docB1');

  -- 9. Hearings
  INSERT INTO public.hearings (workspace_id, case_id, hearing_type, starts_at, ends_at, court_name, court_address, courtroom, judge, format, status)
  VALUES
    (v_ws_a_id, v_case_a1_id, 'Розгляд справи по суті', now() + interval '5 days', now() + interval '5 days 1 hour',
     'Печерський районний суд м. Києва', 'м. Київ, вул. Володимирська, 15', 'Зал 14', 'Суддя Вовк С.В.', 'in_person', 'scheduled'),
    (v_ws_b_id, v_case_b1_id, 'Підготовче засідання', now() + interval '7 days', now() + interval '7 days 1 hour',
     'Галицький районний суд м. Львова', 'м. Львів, вул. Чоловського, 2', 'Зал 3', 'Суддя Коваль М.І.', 'video_conference', 'scheduled');

  -- 10. Tasks (client-visible, pending proposal, internal lawyer-only)
  INSERT INTO public.tasks (workspace_id, case_id, client_id, title, due_date, priority, visibility, status, proposed_by_client)
  VALUES
    (v_ws_a_id, v_case_a1_id, v_client_a1_id, 'Подати клопотання про залучення свідка', now() + interval '3 days', 'high', 'client', 'in_progress', false),
    (v_ws_a_id, v_case_a1_id, v_client_a1_id, 'Узгодити фінальний розрахунок пені', now() + interval '2 days', 'normal', 'client', 'pending_approval', true),
    (v_ws_a_id, v_case_a1_id, v_client_a1_id, 'ВНУТРІШНЯ ЗАДАЧА АДВОКАТА: Тези до дебатів', now() + interval '4 days', 'high', 'internal', 'in_progress', false),
    (v_ws_b_id, v_case_b1_id, v_client_b1_id, 'Зібрати витяги з реєстру нерухомості', now() + interval '4 days', 'normal', 'client', 'todo', false);

  -- 11. Services Catalog
  INSERT INTO public.services_catalog (workspace_id, title, description, category, subcategory, price, price_note, sort_order)
  VALUES
    (v_ws_a_id, 'Комплексне представництво в суді першої інстанції', 'Вивчення матеріалів, позов/відзив, участь у засіданнях.', 'litigation', 'Перша інстанція', 15000, 'від 15 000 грн', 1),
    (v_ws_a_id, 'Усна правова консультація', 'Аналіз ситуації та стратегія захисту (до 60 хв).', 'consultations', 'Правовий аналіз', 1500, '1 500 грн / год', 2),
    (v_ws_b_id, 'Сімейна консультація', 'Консультація щодо поділу майна.', 'consultations', 'Сімейне право', 2000, '2 000 грн', 1);

  -- 12. Invoices (includes a 'draft' invoice that client MUST NOT see)
  INSERT INTO public.invoices (workspace_id, client_id, case_id, invoice_number, service_title, amount, due_date, status, iban_details)
  VALUES
    (v_ws_a_id, v_client_a1_id, v_case_a1_id, 'INV-2026-0042', 'Комплексне представництво в суді', 15000, CURRENT_DATE + 7, 'issued', 'UA683052990000026001234567890'),
    (v_ws_a_id, v_client_a1_id, v_case_a1_id, 'INV-2026-DRAFT', 'Чернетка рахунку (прихована)', 5000, CURRENT_DATE + 14, 'draft', 'UA683052990000026001234567890'),
    (v_ws_b_id, v_client_b1_id, v_case_b1_id, 'INV-B-0001', 'Супровід сімейної справи', 12000, CURRENT_DATE + 10, 'issued', 'UA113052990000026009876543210')
  ON CONFLICT (workspace_id, invoice_number) DO NOTHING;

  -- 13. Messages
  INSERT INTO public.messages (workspace_id, client_id, case_id, sender_id, body)
  VALUES
    (v_ws_a_id, v_client_a1_id, v_case_a1_id, v_client_a1_id, 'Доброго дня! Чи вдалося отримати відповідь на адвокатський запит?'),
    (v_ws_a_id, v_client_a1_id, v_case_a1_id, v_lawyer_a_id,  'Вітаю! Запит подано, очікуємо відповідь до п’ятниці.'),
    (v_ws_b_id, v_client_b1_id, v_case_b1_id, v_client_b1_id, 'Приватне повідомлення клієнта B для адвоката B.');
END $$;
