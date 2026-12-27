# Бекенд, авторизація та адмін-панель «Мій адвокат» — Специфікація та інструкція

Документ описує актуальну архітектуру бекенду, потоки авторизації/онбордингу, веб-адмінку Super Admin, інтеграцію з мобільним застосунком та перелік змін.

---

## 1. Архітектура бекенду (Supabase Cloud)

- **Проєкт Supabase:** `srwjjdbsmxumiugslekj` (`https://srwjjdbsmxumiugslekj.supabase.co`)
- **Стек:** PostgreSQL 15 + Supabase Auth + Row Level Security (RLS) + Realtime + 8 Deno Edge Functions + Custom SMTP (Resend).

### 1.1. Міграції бази даних (`backend/supabase/migrations/`)

1. **`0001_init_schema.sql`** — мульти-тенантна схема БД:
   - Ядро: `profiles`, `workspaces`, `workspace_members`, `workspace_invites`, `device_push_tokens`.
   - Доменні таблиці: `cases`, `case_notes` (окрема таблиця для адвокатської таємниці), `case_documents` (тільки HTTPS-посилання на Google Drive), `hearings`, `tasks`, `services_catalog`, `proposals`, `invoices`, `messages`, `timeline_events`.
   - Ізоляція на рівні БД гарантується складеними зовнішніми ключами `(workspace_id, client_id)` та `(workspace_id, case_id)`.
   - Скрізь застосовано **Soft Delete** (`is_active`, `deleted_at`) і `ON DELETE RESTRICT`.
2. **`0002_rls_policies.sql`** — суворий RLS на всіх 15 таблицях:
   - Адвокати бачать і редагують лише власний активний `workspace_id`.
   - Клієнти бачать лише власні справи/документи/засідання/повідомлення; мають **0 доступу** до `case_notes`, чернеток (`draft`) рахунків/КП, внутрішніх завдань (`visibility = 'internal'`) та подій `lawyer_only = true`.
   - `super_admin` має **0 доступу** до справ, нотаток, чатів, завдань і рахунків.
3. **`0003_triggers_timeline.sql`** — тригери `updated_at`, Column Guards (заборона змінювати `is_super_admin`, `is_active`, `email` напряму через REST), автогенерація `timeline_events` та безпечні `SECURITY DEFINER` RPC (`mark_dialog_read`, `respond_to_proposal`).
4. **`0004_onboarding_and_admin.sql`** — онбординг та адмінка:
   - Додано статус `'approved'` в enum `invite_status`.
   - Додано `profiles.needs_password_setup` (захищено Column Guard-тригером).
   - Додано `workspace_members.onboarding_status` (`'pending' | 'approved'`).
   - Розширено `workspace_invites` колонкою `role` (`'lawyer' | 'client'`) та відкрито `SELECT` метаданих профілів і інвайтів для `super_admin` (без доступу до юридичних даних).

### 1.2. Edge Functions (`backend/supabase/functions/`)

Усі функції використовують спільний `npm:@supabase/supabase-js@2` та перевірку JWT/ролей у `_shared/auth-guard.ts`:

| Функція | Доступ | Призначення |
| :--- | :--- | :--- |
| `admin-create-workspace` | `super_admin` | Створює воркспейс, прив'язує 1 або кілька адвокатів (`pending`), створює інвайти та автоматично надсилає кожному OTP на email. |
| `admin-add-lawyer` | `super_admin` | Додає нового адвоката до існуючого воркспейсу або повторно надсилає OTP (`resend_only: true`). |
| `admin-manage-workspace` | `super_admin` | Призупиняє (`suspend`) або відновлює (`restore`) воркспейс. |
| `invite-client` | `lawyer` | Створює клієнта в `auth.users` / `profiles`, прив'язує до воркспейсу (`pending`) та автоматично надсилає OTP на email клієнта. |
| `complete-onboarding` | Авторизований JWT | Після створення постійного пароля знімає `needs_password_setup = false`, переводить `workspace_members.onboarding_status` і `workspace_invites.status` у **`approved`** та логує активацію клієнта в таймлайн. |
| `accept-invite` | Авторизований JWT | Резервне прийняття інвайту за кодом `ML-XXXX-XXXX` (deep-link `mylawyer://invite?code=...`). |
| `manage-client-access` | `lawyer` | Блокування (`block`) або відновлення (`restore`) доступу клієнта до воркспейсу. |
| `delete-own-account` | Авторизований JWT | Soft Delete профілю/членств, видалення push-токенів і бан у Supabase Auth (вимога App Store 5.1.1(v)). |

---

## 2. Потік авторизації та онбордингу

Публічна самореєстрація в Supabase Auth **вимкнена** (`Allow new users to sign up = OFF`).

1. **Super Admin** входить у веб-адмінку (`admin-web/`) за email + паролем.
2. **Створення воркспейсу:** Super Admin створює воркспейс і вказує email адвоката (або кількох). Бекенд створює акаунти зі статусом **`pending`** і надсилає їм на пошту OTP-код.
3. **Перший вхід адвоката в мобільному застосунку:**
   - На екрані входу є дві вкладки: **«Email та пароль»** (за замовчуванням) і **«Увійти за OTP»**.
   - Адвокат обирає **«Увійти за OTP»**, вводить свій email та код із листа.
   - **Крок 1 з 2:** система просить створити постійний пароль (мін. 8 символів) → викликається `supabase.auth.updateUser({ password })` і Edge Function `complete-onboarding` → статус інвайту та членства змінюється на **`approved`**.
   - **Крок 2 з 2:** пропозиція підключити біометрію (FaceID / TouchID) або натиснути **«Пропустити»**.
   - Адвокат потрапляє на головний екран і може працювати зі справами.
4. **Запрошення клієнта:** адвокат у розділі «Клієнти» додає email клієнта → `invite-client` прив'язує клієнта (`pending`) і надсилає OTP на пошту → клієнт проходить ідентичний онбординг (OTP → створення пароля → біометрія → **`approved`**).
5. **Подальші входи:** користувач входить через **Email та пароль** (перша вкладка) або розблоковує сесію біометрією (токени зберігаються в шифрованому `expo-secure-store`).

---

## 3. Веб-адмінка Super Admin (`admin-web/`)

Окремий легкий веб-інтерфейс без збірки (HTML + CSS + ES Modules), оформлений у чорно-білому мінімалістичному стилі **shadcn/ui** українською мовою:
- `admin-web/index.html` — розмітка, модалки створення воркспейсу та додавання адвоката.
- `admin-web/app.js` — логіка авторизації Super Admin, перегляд KPI, керування воркспейсами, повторна відправка OTP, фільтрація користувачів.
- `admin-web/styles.css` — монохромна тема з контрастними рамками.
- `admin-web/config.js` — URL та публічний ключ Supabase.

**Запуск локально:**
```powershell
npx serve admin-web
```

---

## 4. Інтеграція мобільного застосунку (`src/`)

- `src/lib/supabase.ts` — типізований Supabase-клієнт з адаптером `expo-secure-store` (iOS/Android) та `localStorage` (Web), автооновленням токенів у foreground.
- `src/lib/mappers.ts` — мапінг enum і рядків PostgreSQL у UI-моделі.
- `src/context/role-context.tsx` — сесія Supabase, автовизначення ролі та воркспейсу, `onboardingStep` (`set_password` → `setup_biometrics` → `none`), deep-links `mylawyer://invite`, біометричне блокування.
- `src/context/app-data-context.tsx` — завантаження даних через `@tanstack/react-query`, **Supabase Realtime**-підписка на `messages` і `timeline_events`, реальні CRUD-мутації, RPC `mark_dialog_read` та Edge Functions.
- `src/components/screens/auth-screen.tsx` — екран входу (Email+Пароль / OTP), онбординг створення пароля, налаштування біометрії та екран блокування.

---

## 5. Пошта (Custom SMTP — Resend)

- У Supabase (**Authentication → SMTP Settings**) підключено **Resend** (`smtp.resend.com`, порт `465`, користувач `resend`, API-ключ `supabase-mylawyer`).
- У **Authentication → Email Templates → Magic Link** налаштовано український шаблон з виведенням `{{ .Token }}`.
- **Важливо:** зараз як відправник використовується тестовий `onboarding@resend.dev`. Resend дозволяє надсилати з нього листи **лише на email власника акаунта Resend (`greencastle08@gmail.com`)**. Щоб надсилати OTP на будь-які email адвокатів і клієнтів:
  1. Додайте та підтвердіть власний домен у [resend.com/domains](https://resend.com/domains).
  2. У Supabase (**Authentication → SMTP Settings**) змініть **Sender email** на `noreply@ваш-домен`.

---

## 6. Корисні команди

### Деплой міграцій та Edge Functions у Supabase
```powershell
npx supabase login --token sbp_ваш_токен
npx supabase link --project-ref srwjjdbsmxumiugslekj --workdir backend
npx supabase db push --remote --workdir backend
npx supabase functions deploy --workdir backend
```

### Запуск мобільного застосунку (Expo)
Локальний `.env.local` (не комітиться в Git):
```env
EXPO_PUBLIC_SUPABASE_URL=https://srwjjdbsmxumiugslekj.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable_key>
```
Запуск Metro Bundler (з обмеженням воркерів для економії RAM на Windows):
```powershell
npx expo start -c --max-workers 1
```
*(Токен `EXPO_TOKEN` збережено в змінних середовища Windows через `setx`, тому авторизація `advokatlink` підхоплюється автоматично).*

---

## 7. Що змінено сьогодні

1. Підключено реальний бекенд Supabase до мобільного UI: реалізовано `RoleProvider` (реальна сесія, визначення ролі/воркспейсу, біометрія, deep-links), `AppDataProvider` (`@tanstack/react-query` + Supabase Realtime + CRUD + RPC) та мапери `src/lib/mappers.ts`.
2. Прибрано захардкожені мок-ідентифікатори (`client-kovalenko`, `lawyerMockUser`) з екранів справ, рахунків, чатів, клієнтів і налаштувань акаунта; додано керування біометрією та видалення акаунта (`delete-own-account`).
3. Додано міграцію `0004_onboarding_and_admin.sql` (`needs_password_setup`, `onboarding_status`, статус `approved`, RLS-доступ метаданих для `super_admin`).
4. Оновлено та додано Edge Functions: `admin-create-workspace` (мульти-адвокати + авто-OTP), `admin-add-lawyer`, `invite-client` (авто-OTP), `complete-onboarding`, `_shared/otp.ts`; переведено імпорти на `npm:@supabase/supabase-js@2` для хмарного деплою без Docker.
5. Створено окрему веб-адмінку `admin-web/` українською мовою у мінімалістичному чорно-білому стилі **shadcn/ui** (керування воркспейсами, адвокатами, повторною відправкою OTP і статусами `pending`/`approved`, без поля IBAN).
6. Оновлено екран входу (`src/components/screens/auth-screen.tsx`): Email+пароль за замовчуванням, друга вкладка OTP (плейсхолдер `••••••••`), покроковий онбординг (створення пароля → біометрія), прибрано демо-режим.
7. Накачено всі 4 міграції та задеплоєно всі 8 Edge Functions у проєкт `xqasoxiujqzdfnbmuctl`, підключено Resend Custom SMTP, оновлено шаблон OTP-листа з `{{ .Token }}` і надано права `super_admin` для `greencastle08@gmail.com`.
