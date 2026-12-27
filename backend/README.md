# Backend «Мій адвокат» (Supabase Cloud & Local Dev)

Бекенд побудований на **Supabase (PostgreSQL 15 + Auth + RLS + Realtime + 8 Deno Edge Functions)** із суворою мульти-тенантною ізоляцією робочих просторів адвокатів (`workspaces` + `workspace_members` + складені зовнішні ключі + RLS + Column Guards).

Детальна архітектура описана в [BACKEND_SPECIFICATION.md](../BACKEND_SPECIFICATION.md) та операційному гайді [BACKEND_GUIDE.md](../BACKEND_GUIDE.md).

---

## Структура

### Міграції та БД (`supabase/`)
- `supabase/config.toml` — конфігурація Supabase CLI (публічна самореєстрація вимкнена, увімкнений 6-значний Email OTP).
- `supabase/migrations/0001_init_schema.sql` — 15 таблиць, enum-типи, `workspace_members`, `workspace_invites`, складені FK, Soft Delete та індекси.
- `supabase/migrations/0002_rls_policies.sql` — multi-tenant RLS-політики (адвокати ізольовані між собою; `case_notes` закриті від клієнтів; `super_admin` має 0 доступу до юридичних даних).
- `supabase/migrations/0003_triggers_timeline.sql` — тригери `updated_at`, захист службових колонок (Column Guards), автозапис `timeline_events` та безпечні RPC (`mark_dialog_read`, `respond_to_proposal`).
- `supabase/migrations/0004_onboarding_and_admin.sql` — статус `approved` в `invite_status`, `profiles.needs_password_setup`, `workspace_members.onboarding_status`, `workspace_invites.role` (`lawyer` | `client`) та RLS-доступ метаданих для веб-адмінки `super_admin`.
- `supabase/seed.sql` — тестові дані: 1 `super_admin`, 2 ізольовані адвокати (`Workspace A` і `Workspace B`), клієнти та тестовий інвайт `ML-TEST-2026`.
- `supabase/tests/rls_isolation_test.sql` — автоматичний SQL-тест ізоляції просторів і прав доступу.

### Edge Functions (`supabase/functions/`)
Усі функції використовують `npm:@supabase/supabase-js@2` (деплояться в Supabase Cloud без локального Docker) і спільні модулі `_shared/supabase-admin.ts`, `_shared/auth-guard.ts`, `_shared/cors.ts`, `_shared/otp.ts`:
- `admin-create-workspace` (`super_admin`) — створення воркспейсу, прив'язка 1..N адвокатів (`pending`), створення інвайтів та авто-відправка OTP.
- `admin-add-lawyer` (`super_admin`) — додавання адвоката до воркспейсу або повторна відправка OTP (`resend_only: true`).
- `admin-manage-workspace` (`super_admin`) — призупинення (`suspend`) або відновлення (`restore`) воркспейсу.
- `invite-client` (`lawyer`) — створення клієнта, прив'язка до воркспейсу (`pending`), створення інвайту та авто-відправка OTP.
- `complete-onboarding` (`JWT`) — завершення встановлення постійного пароля → статус `approved` для членства й інвайтів.
- `accept-invite` (`JWT`) — резервне прийняття інвайту за кодом `ML-XXXX-XXXX` (`mylawyer://invite?code=...`).
- `manage-client-access` (`lawyer`) — блокування (`block`) або відновлення (`restore`) клієнта + деактивація push-токенів.
- `delete-own-account` (`JWT`) — Soft Delete профілю/членств, видалення push-токенів та бан у Supabase Auth (Apple 5.1.1(v)).

### Скрипти (`scripts/`)
- `scripts/create-workspace.mjs` — резервна CLI-утиліта для створення воркспейсу (основний інтерфейс — веб-адмінка `admin-web/`).

---

## Варіант A: Деплой у Supabase Cloud (основний)

1. Створіть або відкрийте проєкт у [supabase.com](https://supabase.com) (**Free Tier — $0/міс**, EU-регіон; поточний проєкт: `srwjjdbsmxumiugslekj`).
2. У *Authentication → SMTP Settings* підключіть Custom SMTP (**Resend**, `smtp.resend.com:465`), а в *Email Templates → Magic Link* налаштуйте шаблон з виведенням `{{ .Token }}`.
   > Для надсилання листів на довільні email підтвердіть власний домен у Resend і змініть відправника з тестового `onboarding@resend.dev`.
3. У *Authentication → Providers → Email* вимкніть **Allow new users to sign up**.
4. Прив'яжіть проєкт, накатіть міграції та задеплойте Edge Functions:
   ```bash
   npx supabase login --token <your_token>
   npx supabase link --project-ref srwjjdbsmxumiugslekj --workdir backend
   npx supabase db push --remote --workdir backend
   npx supabase functions deploy --workdir backend
   ```
5. Згенеруйте TypeScript-типи для мобільного застосунку (після змін у схемі):
   ```bash
   npx supabase gen types typescript --linked --workdir backend > src/types/database.types.ts
   ```

---

## Варіант B: Локальний запуск через Docker + Supabase CLI

```bash
# Запустити локальний Supabase (Postgres + Auth + Studio + Inbucket для листів)
npx supabase start --workdir backend

# Перестворити БД, накатити всі 4 міграції та seed.sql
npx supabase db reset --workdir backend

# Запустити тест ізоляції RLS
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f backend/supabase/tests/rls_isolation_test.sql
```

Локальна панель управління: `http://127.0.0.1:54323`, перехоплювач листів Inbucket: `http://127.0.0.1:54324`.

### Тестові акаунти з `seed.sql` (пароль: `TestPass123!`)
- **Глобальний адмін:** `admin@mylawyer.local`
- **Адвокат A:** `lawyer1@mylawyer.local` (клієнти: `o.kovalenko@example.com`, `melnyk@agrotrade.ua`, інвайт: `ML-TEST-2026`)
- **Адвокат B:** `lawyer2@mylawyer.local` (клієнт: `client.b@example.com`)
