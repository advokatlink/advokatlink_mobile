# Backend «Мій адвокат» (Supabase — Phase 1 Free Tier)

Бекенд построен на **Supabase (PostgreSQL + Auth + RLS + Edge Functions)** со строгой мульти-тенантной изоляцией рабочих пространств адвокатов (`workspaces` + `workspace_members` + составные внешние ключи + RLS).

Подробная архитектура описана в [BACKEND_SPECIFICATION.md](../BACKEND_SPECIFICATION.md).

---

## Структура

- `supabase/config.toml` — конфигурация Supabase CLI (отключена публичная саморегистрация, включён 6-значный Email OTP).
- `supabase/migrations/0001_init_schema.sql` — таблицы, enum-типы, `workspace_members`, `workspace_invites`, составные FK и индексы.
- `supabase/migrations/0002_rls_policies.sql` — multi-tenant RLS-политики (адвокаты изолированы друг от друга; `case_notes` закрыты от клиентов; `super_admin` не видит дела/заметки/чаты).
- `supabase/migrations/0003_triggers_timeline.sql` — триггеры `updated_at`, защита служебных колонок, автозапись `timeline_events` и RPC (`mark_dialog_read`, `respond_to_proposal`).
- `supabase/seed.sql` — тестовые данные: 1 `super_admin`, 2 изолированных адвоката (`Workspace A` и `Workspace B`), клиенты и тестовый инвайт `ML-TEST-2026`.
- `supabase/tests/rls_isolation_test.sql` — автоматический SQL-тест изоляции пространств и прав доступа.

---

## Вариант A: Развернуть бесплатно в Supabase Cloud (рекомендуется для тестов с телефона)

1. Создайте бесплатный проект на [supabase.com](https://supabase.com) (**Free Tier — $0/мес**, регион **Central EU — Frankfurt `eu-central-1`**).
2. Подключите бесплатный Custom SMTP (чтобы не упираться в лимит встроенного SMTP 2 письма/час):
   - **Resend Free** (3 000 писем/мес) или **Brevo Free** (300 писем/день) → *Project Settings → Authentication → SMTP Settings*.
3. В *Authentication → Providers → Email* отключите **Allow new users to sign up** (регистрация только через инвайты и `super_admin`).
4. Привяжите проект через Supabase CLI и примените миграции:
   ```bash
   npx supabase login
   npx supabase link --project-ref <YOUR_PROJECT_REF> --workdir backend
   npx supabase db push --workdir backend
   ```
   *(Либо выполните файлы из `backend/supabase/migrations/` по порядку `0001` → `0002` → `0003` прямо в SQL Editor в панели Supabase).*
5. Сгенерируйте TypeScript-типы для мобильного приложения:
   ```bash
   npx supabase gen types typescript --linked --workdir backend > src/types/database.types.ts
   ```

---

## Вариант B: Локальный запуск через Docker + Supabase CLI (бесплатно и офлайн)

```bash
# Запустить локальный Supabase (Postgres + Auth + Studio + Inbucket для писем)
npx supabase start --workdir backend

# Пересоздать БД, накатить все миграции и seed.sql
npx supabase db reset --workdir backend

# Запустить тест изоляции RLS (все 5 проверок должны пройти без ошибок)
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f backend/supabase/tests/rls_isolation_test.sql
```

После `supabase start` локальная панель управления доступна по адресу `http://127.0.0.1:54323`, а перехватчик писем (OTP и инвайтов) — `http://127.0.0.1:54324`.

### Тестовые аккаунты из `seed.sql` (пароль: `TestPass123!`)
- **Глобальный админ:** `admin@mylawyer.local`
- **Адвокат A:** `lawyer1@mylawyer.local` (клиенты: `o.kovalenko@example.com`, `melnyk@agrotrade.ua`, инвайт: `ML-TEST-2026`)
- **Адвокат B:** `lawyer2@mylawyer.local` (клиент: `client.b@example.com`)
