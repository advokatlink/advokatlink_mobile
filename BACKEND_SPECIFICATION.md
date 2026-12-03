# СПЕЦИФІКАЦІЯ БЕКЕНДУ
## Мобільний застосунок «Мій адвокат» (iOS & Android)

> **Версія документа:** 2.0 (Multi-tenant ізоляція, OTP-онбординг `pending → approved`, Supabase Realtime, веб-адмінка Super Admin)  
> **Архітектура:** BaaS на базі **Supabase** (PostgreSQL 15+ / Auth / RLS / Realtime / 8 Deno Edge Functions)  
> **Проєкт Supabase Cloud:** `xqasoxiujqzdfnbmuctl` (`https://xqasoxiujqzdfnbmuctl.supabase.co`, EU-регіон)  
> **Інфраструктура Етапу 1:** **$0 / міс** (Supabase Cloud Free Tier + Resend Free Custom SMTP + Expo Push на етапі сповіщень)  
> **Авторизація:** Email + пароль (за замовчуванням) / Email + 6-значний OTP-код (перший вхід) + локальна біометрія (FaceID / TouchID)  
> **Модель доступу:** Глобальний адмін (`super_admin` через `admin-web/`) → Робочі простори адвокатів (`workspaces`) → Клієнти (`workspace_members` / `workspace_invites`)  
> **Синхронізація та чат:** PostgREST API (`@tanstack/react-query`) + **Supabase Realtime** (`postgres_changes` для `messages` і `timeline_events`) + pull-to-refresh  
> **Організація коду:** Монорепозиторій — `backend/` (міграції, Edge Functions, скрипти) + `admin-web/` (веб-адмінка) + `src/` (мобільний застосунок)

---

## 1. Загальна архітектура та інфраструктура (Етап 1)

### 1.1. Стек та безкоштовна інфраструктура ($0/міс)

| Компонент | Сервіс (Free Tier) | Ліміти безкоштовного тарифу | Особливості та обмеження |
| :--- | :--- | :--- | :--- |
| **БД, Auth, REST API, Realtime, Edge Functions** | **Supabase Cloud Free** (EU) | 500 MB PostgreSQL, 50 000 MAU, 500 000 викликів Edge Functions/міс | Автопауза через 7 днів неактивності (пробуджується в 1 клік у Dashboard); для продакшену — перехід на Pro (\$25/міс) або self-hosted VPS. |
| **Локальна розробка** | **Supabase CLI + Docker** *(опціонально)* | Без обмежень, локальний Postgres + Inbucket | Усі Edge Functions використовують `npm:@supabase/supabase-js@2`, що дозволяє деплоїти напряму в Supabase Cloud без локального Docker. |
| **Надсилання Email (OTP)** | **Resend Free** як Custom SMTP у Supabase Auth (`smtp.resend.com:465`) | 3 000 листів/міс (100/день) | Тестовий відправник `onboarding@resend.dev` надсилає листи лише на email власника акаунта Resend; для бойової роботи потрібно підтвердити власний домен у Resend. |
| **Веб-адмінка Super Admin** | Статичний SPA (`admin-web/`) | $0 (HTML + CSS + ES Modules без збірки) | Локальний запуск через `npx serve admin-web` або деплой на будь-який статичний хостинг (Cloudflare Pages / Netlify / Vercel). |
| **Храніння документів** | **Google Drive адвоката** | Безкоштовно (файли не зберігаються на сервері) | У БД зберігаються виключно HTTPS-посилання на папки/документи (`https://drive.google.com/...`). |
| **Push-сповіщення та нагадування** *(заплановано)* | **Expo Push Service** + `pg_cron` / `pg_net` | Безкоштовно | Таблиця `device_push_tokens` та очищення токенів вже в БД; Edge Functions `send-push` і `hearing-reminders` плануються на Етапі 4. |

### 1.2. Схема взаємодії

```mermaid
flowchart TB
    subgraph Admin["Глобальний адмін (super_admin)"]
        AdminWeb["Веб-адмінка admin-web/\n(shadcn/ui стиль) + CLI скрипт"]
    end

    subgraph Mobile["Expo / React Native App (iOS & Android)"]
        LawyerApp["Інтерфейс Адвоката\n(активний workspace_id)"]
        ClientApp["Інтерфейс Клієнта\n(прив'язаний до workspace_id)"]
        Query["@tanstack/react-query\n+ Supabase Realtime"]
        Secure["expo-secure-store\n+ expo-local-authentication"]
    end

    subgraph Supabase["Supabase Cloud (xqasoxiujqzdfnbmuctl)"]
        Auth["Supabase Auth\n(Email+Password / 6-digit OTP)\nPublic signup = OFF"]
        API["PostgREST API\n(HTTPS + JWT)"]
        RT["Supabase Realtime\n(messages, timeline_events)"]
        DB[("PostgreSQL 15\nStrict Multi-Tenant RLS\n+ Composite FK\n+ Column Guards + Triggers")]
        Edge["8 Edge Functions (Deno/TS)\n- admin-create-workspace\n- admin-add-lawyer\n- admin-manage-workspace\n- invite-client\n- complete-onboarding\n- accept-invite\n- manage-client-access\n- delete-own-account"]
    end

    subgraph External["Зовнішні сервіси"]
        SMTP["Resend Custom SMTP\n(Шаблон OTP {{ .Token }})"]
        GDrive["Google Drive (посилання)"]
    end

    AdminWeb -->|JWT super_admin| Edge
    AdminWeb -->|SELECT metadata| API
    LawyerApp -->|REST + JWT| API
    ClientApp -->|REST + JWT| API
    Query <-->|postgres_changes| RT
    LawyerApp -->|invite-client / manage-client-access| Edge
    ClientApp -->|complete-onboarding / accept-invite| Edge
    Auth --> SMTP
    Edge -->|/auth/v1/otp| Auth
    API --> DB
    RT --> DB
    Edge -->|service_role| DB
```

### 1.3. Ключові архітектурні принципи
1. **Абсолютна ізоляція робочих просторів (Tenant Isolation):**
   - Кожен адвокат (або команда адвокатів у спільному кабінеті) працює у власному `workspace_id`. Між даними різних воркспейсів немає жодних перетинів.
   - Ізоляція гарантується **на двох рівнях одночасно**:
     1. **Рівень схеми БД:** складені зовнішні ключі `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)` та `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)` — навіть програмно неможливо прив'язати клієнта або справу чужого воркспейсу.
     2. **Рівень доступу (PostgreSQL RLS):** кожен SQL-запит перевіряє активне членство `auth.uid()` у `workspace_members`, активність самого `workspaces.is_active` та активність профілю `profiles.is_active`.
2. **Захист адвокатської таємниці (включно з ізоляцією від `super_admin`):**
   - `super_admin` керує лише створенням/призупиненням воркспейсів, додаванням адвокатів та переглядом метаданих (`workspaces`, `workspace_members`, `profiles`, `workspace_invites`). У `super_admin` **0 доступу** до справ, нотаток, документів, засідань, завдань, прайсу, КП, рахунків, чатів та стрічки подій.
   - Внутрішні нотатки адвоката винесені в окрему таблицю `case_notes` (оскільки RLS фільтрує рядки, а не колонки) з повною забороною доступу для `client`.
3. **Soft Delete всюди:** фізичне видалення (`DELETE`) заборонено RLS-політиками (крім очищення `device_push_tokens` при видаленні акаунта); використовується архівація (`is_active = false`, `deleted_at = now()`) та `ON DELETE RESTRICT`.
4. **Закрита реєстрація:** публічна самореєстрація в Supabase Auth вимкнена (`Allow new users to sign up = OFF`). Акаунти створюються виключно серверними Edge Functions (`admin-create-workspace`, `admin-add-lawyer`, `invite-client`).

---

## 2. Структура репозиторію

```text
my-lawyer/
├── admin-web/                             # Веб-адмінка Super Admin (HTML + CSS + ES Modules, стиль shadcn/ui)
│   ├── index.html                         # Розмітка, модалки створення воркспейсу та додавання адвоката
│   ├── app.js                             # Логіка авторизації Super Admin, KPI, керування воркспейсами, resend OTP
│   ├── styles.css                         # Монохромна тема з контрастними рамками
│   └── config.js                          # URL та публічний ключ Supabase
├── src/
│   ├── lib/
│   │   ├── supabase.ts                    # Типізований Supabase-клієнт + SecureStore / localStorage адаптер
│   │   └── mappers.ts                     # Мапінг enum та рядків PostgreSQL у UI-моделі
│   ├── types/
│   │   └── database.types.ts              # Типи таблиць та enum PostgreSQL
│   ├── context/
│   │   ├── role-context.tsx               # Сесія Supabase, роль/воркспейс, onboardingStep, deep-links, біометрія
│   │   └── app-data-context.tsx           # TanStack Query + Supabase Realtime + CRUD + RPC + Edge Functions
│   └── components/screens/
│       └── auth-screen.tsx                # Вхід (Email+Пароль / OTP), онбординг (пароль → біометрія), екран блокування
├── backend/
│   ├── README.md                          # Інструкція розгортання та локального запуску бекенду
│   ├── scripts/
│   │   └── create-workspace.mjs           # Резервна CLI-утиліта для створення воркспейсу (Node.js)
│   └── supabase/
│       ├── config.toml                    # Конфігурація Supabase CLI
│       ├── seed.sql                       # Тестові дані (2 ізольовані адвокати + клієнти + super_admin)
│       ├── tests/
│       │   └── rls_isolation_test.sql     # Автоматичний SQL-тест ізоляції RLS
│       ├── migrations/
│       │   ├── 0001_init_schema.sql       # 15 таблиць, enum-типи, складені FK, індекси
│       │   ├── 0002_rls_policies.sql      # Multi-tenant RLS-політики та helper-функції
│       │   ├── 0003_triggers_timeline.sql # Тригери updated_at, Column Guards, автозапис timeline_events, RPC
│       │   └── 0004_onboarding_and_admin.sql # Статус approved, needs_password_setup, onboarding_status, RLS для super_admin
│       └── functions/
│           ├── deno.json                  # Конфігурація Deno
│           ├── _shared/
│           │   ├── supabase-admin.ts      # Service role клієнт (npm:@supabase/supabase-js@2)
│           │   ├── auth-guard.ts          # Перевірка JWT, активного профілю, ролі lawyer та super_admin
│           │   ├── cors.ts                # CORS-заголовки та JSON/error helpers
│           │   └── otp.ts                 # ensureAuthUser, generateInviteCode, sendOtpEmail (/auth/v1/otp)
│           ├── admin-create-workspace/    # [super_admin] Створити воркспейс + 1..N адвокатів (pending) + авто-OTP
│           ├── admin-add-lawyer/          # [super_admin] Додати адвоката до воркспейсу або resend_only OTP
│           ├── admin-manage-workspace/    # [super_admin] Призупинити (suspend) / відновити (restore) воркспейс
│           ├── invite-client/             # [lawyer] Створити клієнта, прив'язати (pending) + авто-OTP + deep-link
│           ├── complete-onboarding/       # [JWT] Завершити встановлення пароля → статус approved
│           ├── accept-invite/             # [JWT] Резервне прийняття інвайту за кодом ML-XXXX-XXXX
│           ├── manage-client-access/      # [lawyer] Заблокувати (block) / відновити (restore) клієнта
│           └── delete-own-account/        # [JWT] Soft Delete акаунта + бан у Auth (Apple 5.1.1(v))
├── BACKEND_GUIDE.md                       # Операційний гайд по розгорнутому бекенду та адмінці
├── BACKEND_SPECIFICATION.md               # Цей документ
└── SPECIFICATION.md                       # Функціональна специфікація мобільного застосунку
```

---

## 3. Схема бази даних (PostgreSQL 15, Multi-Tenant)

### 3.1. Enum-типи

```sql
CREATE TYPE workspace_role AS ENUM ('lawyer', 'client');
CREATE TYPE invite_status AS ENUM ('pending', 'accepted', 'approved', 'revoked', 'expired');

CREATE TYPE case_type AS ENUM ('civil', 'commercial', 'criminal', 'administrative');
CREATE TYPE case_status AS ENUM ('active', 'suspended', 'completed');

CREATE TYPE hearing_format AS ENUM ('in_person', 'video_conference');
CREATE TYPE hearing_status AS ENUM ('scheduled', 'completed', 'postponed', 'cancelled');

CREATE TYPE task_priority AS ENUM ('low', 'normal', 'high');
CREATE TYPE task_visibility AS ENUM ('internal', 'client');
CREATE TYPE task_status AS ENUM ('pending_approval', 'todo', 'in_progress', 'done', 'rejected');

CREATE TYPE service_category AS ENUM ('litigation', 'consultations', 'documents', 'investigative');
CREATE TYPE proposal_status AS ENUM ('draft', 'sent', 'accepted', 'declined');
CREATE TYPE invoice_status AS ENUM ('draft', 'issued', 'paid', 'partially_paid', 'overdue', 'cancelled');
CREATE TYPE timeline_event_type AS ENUM ('case', 'hearing', 'invoice', 'task', 'message', 'system');
```

### 3.2. Таблиці ядра (Мульти-тенантність, ролі, онбординг та інвайти)

#### 1. `profiles` — Глобальні профілі користувачів (1:1 з `auth.users`)
| Поле | Тип | Опис |
| :--- | :--- | :--- |
| `id` | `uuid PK REFERENCES auth.users(id)` | ID користувача |
| `email` | `text NOT NULL` | Email (захищено Column Guard від зміни напряму через REST) |
| `full_name` | `text NOT NULL` | ПІБ або назва компанії |
| `phone` | `text` | Контактний телефон |
| `is_super_admin` | `boolean NOT NULL DEFAULT false` | Прапорець глобального адміна (захищено Column Guard) |
| `needs_password_setup` | `boolean NOT NULL DEFAULT false` | Чи має користувач створити постійний пароль після першого OTP-входу (міграція `0004`, захищено Column Guard) |
| `certificate_number` | `text` | Номер свідоцтва адвоката |
| `certificate_date` | `text` | Дата видачі свідоцтва |
| `certificate_issued_by` | `text` | Орган видачі свідоцтва |
| `is_active` | `boolean NOT NULL DEFAULT true` | Глобальна активність акаунта (захищено Column Guard) |
| `deleted_at` | `timestamptz` | Мітка Soft Delete (захищено Column Guard) |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Дата створення |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Дата оновлення |

#### 2. `workspaces` — Ізольовані робочі простори адвокатів
| Поле | Тип | Опис |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | Ідентифікатор робочого простору |
| `owner_id` | `uuid NOT NULL REFERENCES profiles(id)` | Головний адвокат (перший зі списку при створенні) |
| `title` | `text NOT NULL` | Назва кабінету / ПІБ адвоката |
| `contact_phone` | `text` | Телефон адвоката для кнопки швидкого дзвінка |
| `default_iban` | `text` | IBAN за замовчуванням для рахунків *(опціонально, не виводиться у формі `admin-web/`)* |
| `is_active` | `boolean NOT NULL DEFAULT true` | Якщо `false` — простір призупинено `super_admin` |
| `created_by` | `uuid REFERENCES profiles(id)` | Який `super_admin` створив простір |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Дата створення |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Дата оновлення |

#### 3. `workspace_members` — Прив'язка користувачів до робочих просторів
> **Ключова таблиця ізоляції.** Дозволяє підключати кількох адвокатів до одного кабінету та гарантує повну ізоляцію клієнта між різними воркспейсами.

| Поле | Тип | Опис |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | ID членства |
| `workspace_id` | `uuid NOT NULL REFERENCES workspaces(id)` | Робочий простір |
| `user_id` | `uuid NOT NULL REFERENCES profiles(id)` | Користувач |
| `role` | `workspace_role NOT NULL` | `'lawyer'` або `'client'` |
| `onboarding_status` | `text NOT NULL DEFAULT 'approved'` | `'pending'` (до створення пароля) → `'approved'` після `complete-onboarding` (міграція `0004`) |
| `is_active` | `boolean NOT NULL DEFAULT true` | Доступ до цього воркспейсу (адвокат може блокувати/відновлювати клієнта) |
| `invited_by` | `uuid REFERENCES profiles(id)` | Хто запросив (`super_admin` або `lawyer`) |
| `joined_at` | `timestamptz NOT NULL DEFAULT now()` | Дата приєднання |
| `deleted_at` | `timestamptz` | Мітка Soft Delete |
| **Constraint** | `UNIQUE (workspace_id, user_id)` | Використовується для складених FK у доменних таблицях |

#### 4. `workspace_invites` — Журнал запрошень (адвокатів та клієнтів)
| Поле | Тип | Опис |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | ID інвайту |
| `workspace_id` | `uuid NOT NULL REFERENCES workspaces(id)` | Цільовий воркспейс |
| `invited_by` | `uuid NOT NULL REFERENCES profiles(id)` | Хто запросив (`super_admin` або `lawyer`) |
| `invite_code` | `text NOT NULL UNIQUE` | Одноразовий код (напр. `ML-8K4P-2X9Q`) |
| `client_email` | `text NOT NULL` | Email запрошеного користувача (адвоката або клієнта) |
| `client_name` | `text NOT NULL` | ПІБ / назва користувача |
| `client_phone` | `text` | Телефон (опціонально) |
| `role` | `workspace_role NOT NULL DEFAULT 'client'` | `'lawyer'` або `'client'` (додано в міграції `0004`) |
| `status` | `invite_status NOT NULL DEFAULT 'pending'` | `pending`, `approved`, `accepted`, `revoked`, `expired` |
| `expires_at` | `timestamptz NOT NULL` | Термін дії (за замовчуванням +7 днів) |
| `accepted_by` | `uuid REFERENCES profiles(id)` | Хто активував інвайт |
| `accepted_at` | `timestamptz` | Час активації |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Дата створення |

#### 5. `device_push_tokens` — Токени пристроїв для Expo Push
| Поле | Тип | Опис |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | ID запису |
| `user_id` | `uuid NOT NULL REFERENCES profiles(id)` | Користувач |
| `expo_push_token` | `text NOT NULL UNIQUE` | Токен `ExponentPushToken[...]` |
| `platform` | `text NOT NULL CHECK (platform IN ('ios', 'android'))` | Платформа |
| `is_active` | `boolean NOT NULL DEFAULT true` | Чи активний токен |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Останнє оновлення |

---

### 3.3. Доменні таблиці (усі суворо прив'язані до `workspace_id`)

> **Гарантія відсутності перетинів:** у всіх клієнтських таблицях (`cases`, `tasks`, `proposals`, `invoices`, `messages`) задано складений зовнішній ключ:  
> `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`

#### 6. `cases` — Справи (публічна частина, БЕЗ приватних нотаток)
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `case_number` (`text NOT NULL`), `title` (`text NOT NULL`), `description` (`text`)
- `case_type` (`case_type NOT NULL`), `status` (`case_status NOT NULL DEFAULT 'active'`)
- `public_case_state` (`text NOT NULL DEFAULT ''`), `public_state_updated_at` (`timestamptz NOT NULL DEFAULT now()`)
- `google_drive_folder_url` (`text`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`
- `UNIQUE (workspace_id, id)` — для складеного FK із дочірніх таблиць (`case_notes`, `case_documents`, `hearings`).

#### 7. `case_notes` — Внутрішні нотатки адвоката (ТІЛЬКИ `lawyer`)
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid NOT NULL`), `author_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `content` (`text NOT NULL`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 8. `case_documents` — Посилання на документи справи в Google Drive
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `title` (`text NOT NULL`), `doc_type` (`text NOT NULL`), `drive_url` (`text NOT NULL`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`

#### 9. `hearings` — Судові засідання
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `hearing_type` (`text`), `starts_at` (`timestamptz NOT NULL`), `ends_at` (`timestamptz`)
- `court_name` (`text NOT NULL`), `court_address` (`text`), `courtroom` (`text`), `judge` (`text`)
- `format` (`hearing_format NOT NULL DEFAULT 'in_person'`), `video_conference_url` (`text`)
- `status` (`hearing_status NOT NULL DEFAULT 'scheduled'`), `note` (`text`)
- `reminder_sent_24h` (`boolean NOT NULL DEFAULT false`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 10. `tasks` — Завдання та строки
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid`), `client_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `title` (`text NOT NULL`), `description` (`text`), `due_date` (`timestamptz`)
- `priority` (`task_priority NOT NULL DEFAULT 'normal'`)
- `visibility` (`task_visibility NOT NULL DEFAULT 'client'`)
- `status` (`task_status NOT NULL DEFAULT 'todo'`), `proposed_by_client` (`boolean NOT NULL DEFAULT false`)
- `reminder_sent` (`boolean NOT NULL DEFAULT false`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 11. `services_catalog` — Прайс-лист послуг адвоката
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL REFERENCES workspaces(id)`)
- `title` (`text NOT NULL`), `description` (`text NOT NULL DEFAULT ''`)
- `category` (`service_category NOT NULL`), `subcategory` (`text`)
- `price` (`numeric(12,2) NOT NULL CHECK (price >= 0)`), `price_note` (`text`), `sort_order` (`integer NOT NULL DEFAULT 0`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`, `updated_at`

#### 12. `proposals` — Індивідуальні комерційні пропозиції
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`), `case_id` (`uuid`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `title` (`text NOT NULL`), `items` (`jsonb NOT NULL DEFAULT '[]'`), `total_amount` (`numeric(12,2) NOT NULL CHECK (total_amount >= 0)`), `terms` (`text`)
- `status` (`proposal_status NOT NULL DEFAULT 'draft'`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`, `updated_at`

#### 13. `invoices` — Рахунки та оплати
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`), `case_id` (`uuid`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `invoice_number` (`text NOT NULL`), `service_title` (`text NOT NULL`), `description` (`text`)
- `amount` (`numeric(12,2) NOT NULL CHECK (amount >= 0)`), `issued_date` (`date NOT NULL DEFAULT CURRENT_DATE`), `due_date` (`date`)
- `payment_link` (`text`), `iban_details` (`text`), `status` (`invoice_status NOT NULL DEFAULT 'draft'`), `paid_at` (`timestamptz`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 14. `messages` — Чат клієнта та адвоката
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`), `case_id` (`uuid`), `sender_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `FOREIGN KEY (workspace_id, sender_id) REFERENCES workspace_members(workspace_id, user_id)`
- `body` (`text NOT NULL CHECK (length(trim(body)) > 0)`), `read_at` (`timestamptz`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`

#### 15. `timeline_events` — Стрічка змін
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL REFERENCES workspaces(id)`), `client_id` (`uuid`), `case_id` (`uuid`)
- `event_type` (`timeline_event_type NOT NULL`), `title` (`text NOT NULL`), `description` (`text`)
- `lawyer_only` (`boolean NOT NULL DEFAULT false`), `created_at`

---

## 4. Безпека, Multi-Tenant RLS, Column Guards та RPC

### 4.1. Helper-функції PostgreSQL (`SECURITY DEFINER`, `STABLE`)
Усі RLS-політики спираються на helper-функції, які перевіряють активність користувача, його роль та активність воркспейсу:
- `is_workspace_lawyer(p_workspace_id uuid)` — перевіряє активне членство `role = 'lawyer'` у `workspace_members` + `workspaces.is_active = true` + `profiles.is_active = true`.
- `is_workspace_client(p_workspace_id uuid)` — перевіряє активне членство `role = 'client'` у `workspace_members` + `workspaces.is_active = true` + `profiles.is_active = true`.
- `is_super_admin()` — перевіряє `profiles.is_super_admin = true AND is_active = true`.
- `can_view_profile(p_target_user_id uuid)` — оновлено в міграції `0004`: дозволяє переглядати власний профіль, адвокату — профілі учасників свого воркспейсу, клієнту — лише профіль свого адвоката, а `super_admin` — метадані профілів для `admin-web/`.

### 4.2. Column Guards та `SECURITY DEFINER` RPC (міграції `0003` і `0004`)
- **Тригер `guard_profile_sensitive_columns`:** для ролі `authenticated` забороняє змінювати напряму через REST колонки `is_super_admin`, `is_active`, `deleted_at`, `email` та `needs_password_setup`. Їх зміна можлива лише через відповідні Edge Functions (`service_role`).
- **RPC `mark_dialog_read(p_workspace_id, p_client_id)`:** безпечно позначає прочитаними (`read_at = now()`) чужі повідомлення у діалозі без відкриття довільного `UPDATE` на `messages`.
- **RPC `respond_to_proposal(p_proposal_id, p_decision)`:** дозволяє клієнту перевести пропозицію виключно зі статусу `sent` у `accepted` або `declined`.

### 4.3. Матриця RLS-политик (актуальна з урахуванням міграції `0004`)

| Таблица | `super_admin` | `lawyer` (у своєму `workspace_id`) | `client` (у своєму `workspace_id`) | `DELETE` |
| :--- | :--- | :--- | :--- | :---: |
| `workspaces` | `SELECT` усіх воркспейсів (зміни через Edge Functions) | `SELECT`, `UPDATE` свого воркспейсу | `SELECT` свого воркспейсу (назва, телефон адвоката) | Заборонено |
| `workspace_members` | `SELECT` усіх (метадані членства та `onboarding_status`) | `SELECT` учасників свого воркспейсу | `SELECT` свої записи та запис адвоката свого воркспейсу | Заборонено |
| `workspace_invites` | `SELECT` усіх інвайтів (для `admin-web/`) | `SELECT`, `UPDATE(status='revoked')` свого воркспейсу | ❌ Немає прямого доступу (активація через Edge Functions) | Заборонено |
| `profiles` | `SELECT` метаданих усіх профілів (для `admin-web/`) | `SELECT` учасників свого воркспейсу; `UPDATE` свого профілю | `SELECT` свій профіль та профіль свого адвоката; `UPDATE` своїх `full_name`, `phone` | Заборонено |
| `cases` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | `SELECT` лише де `client_id = auth.uid() AND is_active = true` | Заборонено |
| `case_notes` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | ❌ **Повна заборона (0 рядків)** | Заборонено |
| `case_documents` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | `SELECT` по своїх активних справах | Заборонено |
| `hearings` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | `SELECT` по своїх активних справах | Заборонено |
| `tasks` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | `SELECT` (`client_id = auth.uid() AND visibility = 'client' AND is_active = true`); `INSERT` лише пропозицій (`proposed_by_client = true`, `status = 'pending_approval'`, `visibility = 'client'`) | Заборонено |
| `services_catalog` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | `SELECT` активних послуг свого воркспейсу | Заборонено |
| `proposals` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | `SELECT` (`client_id = auth.uid() AND status != 'draft'`); зміна статусу через RPC `respond_to_proposal` | Заборонено |
| `invoices` | ❌ **0 доступу** | `SELECT`, `INSERT`, `UPDATE` свого воркспейсу | `SELECT` (`client_id = auth.uid() AND status != 'draft' AND is_active = true`) | Заборонено |
| `messages` | ❌ **0 доступу** | `SELECT`, `INSERT` свого воркспейсу; `mark_dialog_read` | `SELECT` свого діалогу; `INSERT` (`client_id = auth.uid() AND sender_id = auth.uid()`); `mark_dialog_read` | Заборонено |
| `timeline_events` | ❌ **0 доступу** | `SELECT` свого воркспейсу | `SELECT` (`client_id = auth.uid() AND lawyer_only = false`) | Заборонено |

---

## 5. Edge Functions та потік онбордингу (OTP → Пароль → Біометрія)

Публічна самореєстрація в Supabase Auth **вимкнена** (`Allow new users to sign up = OFF`). Спільний модуль `_shared/otp.ts` створює користувачів через `admin.auth.admin.createUser({ email_confirm: true })` та ініціює надсилання 6-значного OTP через `POST /auth/v1/otp` з `create_user: false`.

### 5.1. Створення воркспейсу та адвокатів (`Edge Function: admin-create-workspace`)
- **Хто викликає:** `super_admin` (через веб-адмінку `admin-web/` або резервний CLI-скрипт `backend/scripts/create-workspace.mjs`).
- **Вхід:** `{ workspace_title, contact_phone?, default_iban?, lawyers: [{ email, full_name?, phone? }] }` *(підтримує також зворотно-сумісні поля `lawyer_email`, `lawyer_full_name`, `lawyer_phone`)*.
- **Логіка:**
  1. Перевірка `requireSuperAdmin` (JWT + `is_super_admin = true`).
  2. Для кожного адвоката викликається `ensureAuthUser` і створюється/оновлюється `profiles` (для нових користувачів `needs_password_setup = true`).
  3. Створюється ізольований `workspaces` (перший адвокат стає `owner_id`).
  4. Кожен адвокат прив'язується до `workspace_members` з `role = 'lawyer'`, `onboarding_status = 'pending'`.
  5. Створюється запис у `workspace_invites` (`role = 'lawyer'`, `status = 'pending'`, термін 7 днів).
  6. Автоматично надсилається 6-значний OTP на email кожного адвоката (`sendOtpEmail`).
  7. Повертає `{ workspace, lawyers: [{ id, email, full_name, onboarding_status: 'pending', otp_sent, otp_error }] }`.

### 5.2. Додавання адвоката або повторна відправка OTP (`Edge Function: admin-add-lawyer`)
- **Хто викликає:** `super_admin` (з веб-адмінки `admin-web/`).
- **Вхід:** `{ workspace_id, email, full_name?, phone?, resend_only?: boolean }`.
- **Логіка:**
  - Якщо `resend_only: true` — повторно надсилає 6-значний OTP на вказаний `email`.
  - Інакше — створює/знаходить користувача, додає його до `workspace_members` (`role = 'lawyer'`, `onboarding_status = 'pending'`), створює інвайт (`role = 'lawyer'`) та надсилає OTP.

### 5.3. Призупинення / відновлення воркспейсу (`Edge Function: admin-manage-workspace`)
- **Хто викликає:** `super_admin`.
- **Вхід:** `{ workspace_id, action: 'suspend' | 'restore' }`.
- Змінює `workspaces.is_active`. При `suspend` доступ до простору миттєво закривається для всіх адвокатів і клієнтів через RLS.

### 5.4. Запрошення клієнта адвокатом (`Edge Function: invite-client`)
- **Хто викликає:** авторизований `lawyer` з мобільного застосунку (екран «Клієнти»).
- **Вхід:** `{ workspace_id, client_name, client_email, client_phone?, expires_in_days? }`.
- **Логіка:**
  1. Перевірка `requireWorkspaceLawyer(req, admin, workspaceId)`.
  2. Створення/пошук користувача в `auth.users` та `profiles` (`needs_password_setup = true` для нових).
  3. Пряма прив'язка клієнта до `workspace_members` (`role = 'client'`, `is_active = true`, `onboarding_status = 'pending'`).
  4. Відкликання попередніх `pending`-інвайтів для цього email у воркспейсі та запис нового інвайту `ML-XXXX-XXXX` (`role = 'client'`, `status = 'pending'`).
  5. Автоматичне надсилання 6-значного OTP на `client_email`.
  6. Повертає `{ invite, client_id, otp_sent, otp_error, deep_link: 'mylawyer://invite?code=...' }`.

### 5.5. Покроковий перший вхід та `complete-onboarding`
І для адвоката, і для клієнта перший вхід у мобільному застосунку (`src/components/screens/auth-screen.tsx`) проходить за єдиним сценарієм:
1. На екрані входу є дві вкладки: **«Email та пароль»** (за замовчуванням) і **«Увійти за OTP»**.
2. Користувач обирає **«Увійти за OTP»**, вводить email та код із листа → `supabase.auth.verifyOtp`.
3. `RoleProvider` виявляє `profiles.needs_password_setup = true` (або `onboarding_status = 'pending'`) і переводить інтерфейс у `onboardingStep = 'set_password'`:
   - **Крок 1 з 2 (Постійний пароль):** користувач задає постійний пароль (мін. 8 символів) → викликається `supabase.auth.updateUser({ password })`, а потім `Edge Function: complete-onboarding`.
   - `complete-onboarding` (доступ: авторизований JWT) виставляє `profiles.needs_password_setup = false`, переводить усі `pending`-членства користувача в `workspace_members.onboarding_status = 'approved'`, переводить `pending`-інвайти в `workspace_invites.status = 'approved'` і для клієнтів логує подію в `timeline_events` (`lawyer_only = true`: «Клієнт активував акаунт»).
4. **Крок 2 з 2 (`setup_biometrics`):** система пропонує підключити FaceID / TouchID (`expo-local-authentication`) або пропустити цей крок.
5. **Подальші входи:** користувач входить через **«Email та пароль»** або розблоковує збережену сесію біометрією (токени зберігаються в `expo-secure-store` на iOS/Android або `localStorage` на Web).

### 5.6. Резервне прийняття інвайту (`Edge Function: accept-invite`)
- Збережено як резервний механізм для активації коду `ML-XXXX-XXXX` або deep-link `mylawyer://invite?code=...` (перевіряє збіг `lower(invite.client_email) = lower(auth_user.email)`, термін дії та активність воркспейсу).

### 5.7. Блокування / відновлення клієнта (`Edge Function: manage-client-access`)
- **Хто викликає:** `lawyer`.
- **Вхід:** `{ workspace_id, client_id, action: 'block' | 'restore' }`.
- Оновлює `workspace_members.is_active` та `deleted_at`. При `block`, якщо у клієнта не залишилося інших активних воркспейсів, деактивує його `device_push_tokens`.

### 5.8. Видалення власного акаунта (`Edge Function: delete-own-account`, Apple 5.1.1(v))
- **Хто викликає:** будь-який авторизований користувач (з екрана «Аккаунт»).
- Виконує Soft Delete профілю (`profiles.is_active = false`, `deleted_at = now()`), деактивує всі `workspace_members`, видаляє `device_push_tokens` і блокує акаунт у Supabase Auth (`ban_duration: "876000h"`). Юридичний архів справ і рахунків зберігається у воркспейсі адвоката.

---

## 6. Веб-адмінка Super Admin (`admin-web/`)

Окремий легкий веб-інтерфейс без збірки (HTML + CSS + ES Modules), оформлений українською мовою у чорно-білому мінімалістичному стилі **shadcn/ui**:
- Авторизація за email + паролем з обов'язковою перевіркою `profiles.is_super_admin = true && is_active = true`.
- Панель KPI: кількість воркспейсів (активні/призупинені), адвокатів, клієнтів, статус онбордингу (`pending` / `approved`).
- Керування воркспейсами: створення нового воркспейсу з одним або кількома адвокатами (без поля IBAN), додавання адвоката до існуючого воркспейсу, призупинення (`suspend`) та відновлення (`restore`).
- Повторна відправка OTP-коду (`admin-add-lawyer` із `resend_only: true`).
- Перегляд та фільтрація користувачів (пошук, фільтр за роллю та статусом онбордингу) — виключно метадані, без доступу до юридичних даних.

---

## 7. API, синхронізація та Supabase Realtime (`src/`)

Усі CRUD-операції виконуються через типізований `@supabase/supabase-js` (`src/lib/supabase.ts`) + **`@tanstack/react-query`** (`src/context/app-data-context.tsx`):
- **Явна фільтрація за `workspace_id`:** кожен запит передає `.eq('workspace_id', workspaceId)` (прискорює індекси, а RLS виступає гарантією безпеки).
- **Мапінг даних:** `src/lib/mappers.ts` перетворює enum і рядки PostgreSQL у локалізовані UI-моделі.
- **Синхронізація в реальному часі (Supabase Realtime):**
  - `AppDataProvider` підписується на канал `workspace-${workspaceId}` (`postgres_changes`) для таблиць `messages` та `timeline_events` із фільтром `workspace_id=eq.${workspaceId}`.
  - При надходженні змін автоматично інвалідується кеш React Query (`["workspace-data", workspaceId]`).
- **Оновлення токенів:** на iOS/Android автооновлення JWT активне лише коли застосунок у foreground (`AppState === "active"`).
- **Автозапис стрічки (`timeline_events`):** виконується тригерами PostgreSQL (`0003_triggers_timeline.sql`) при оновленні `cases.public_case_state`, створенні/зміні `hearings`, `tasks`, `invoices`, `case_notes`.

---

## 8. Push-сповіщення та захист адвокатської таємниці *(наступний етап)*

- **Уже реалізовано в БД:** таблиця `device_push_tokens` + автоматична деактивація/видалення токенів у `manage-client-access` та `delete-own-account`.
- **Заплановано до впровадження:**
  - Реєстрація токенів у мобільному застосунку через `expo-notifications`.
  - Database Webhooks на `messages`, `cases`, `hearings`, `tasks`, `proposals`, `invoices` → Edge Function `send-push` → Expo Push Service.
  - Планувальник `pg_cron` + `pg_net` (кожні 30 хв) → Edge Function `hearing-reminders` (нагадування за 24 год до засідань і дедлайнів завдань).
- **Правило конфіденційності:** у тексті push-сповіщень **заборонені** ПІБ, номери справ, суми, назви судів і тексти повідомлень. Використовуються виключно нейтральні формулювання (*«Нове повідомлення у додатку „Мій адвокат“»*, *«Оновлено стан вашої справи»*, *«Оновлення у розкладі засідань»*, *«Статус оплати оновлено»*) + мінімальний `data` (`{ type, workspaceId, entityId }`).

---

## 9. Статус реалізації та подальші етапи

- [x] **Етап 1 — Хмарне середовище, схема БД та Multi-Tenant RLS:**
  - Створено проєкт Supabase Cloud (`xqasoxiujqzdfnbmuctl`), підключено Resend Custom SMTP та український OTP-шаблон з `{{ .Token }}`.
  - Накачено міграції `0001_init_schema.sql`, `0002_rls_policies.sql`, `0003_triggers_timeline.sql`, `0004_onboarding_and_admin.sql`.
  - Додано `seed.sql` та SQL-тест ізоляції `rls_isolation_test.sql`.
- [x] **Етап 2 — Edge Functions та веб-адмінка Super Admin:**
  - Реалізовано та задеплоєно всі 8 Edge Functions (`admin-create-workspace`, `admin-add-lawyer`, `admin-manage-workspace`, `invite-client`, `complete-onboarding`, `accept-invite`, `manage-client-access`, `delete-own-account`).
  - Створено веб-адмінку `admin-web/` та резервний CLI-скрипт `backend/scripts/create-workspace.mjs`.
- [x] **Етап 3 — Інтеграція мобільного застосунку з Supabase:**
  - Підключено `RoleProvider` (реальна сесія, автовизначення ролі/воркспейсу, OTP-онбординг, біометрія, deep-links), `AppDataProvider` (`@tanstack/react-query` + Supabase Realtime + CRUD + RPC) та `src/lib/mappers.ts`.
  - Оновлено екран входу (`auth-screen.tsx`) та налаштування акаунта (`delete-own-account`, біометрія).
- [ ] **Етап 4 — Власний SMTP-домен та Push-сповіщення:**
  - Підтвердити власний домен у Resend та змінити відправника з `onboarding@resend.dev` на `noreply@ваш-домен`.
  - Підключити `expo-notifications`, Edge Functions `send-push` і `hearing-reminders`, Database Webhooks та `pg_cron`.
- [ ] **Етап 5 — Аудит безпеки та продакшен-реліз:**
  - Перевірка Supabase Security Advisor, наскрізний тест Soft Delete та Apple 5.1.1(v), перехід на Supabase Pro / VPS перед комерційним запуском.
