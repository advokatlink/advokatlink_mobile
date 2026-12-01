# СПЕЦИФИКАЦИЯ БЕКЕНДА
## Мобильное приложение «Мій адвокат» (iOS & Android)

> **Версия документа:** 1.1 (Multi-tenant изоляция рабочих пространств + бесплатная инфраструктура Этапа 1)  
> **Архитектура:** BaaS на базе **Supabase** (PostgreSQL 15+ / Auth / RLS / Edge Functions / Database Webhooks)  
> **Инфраструктура Этапа 1:** **$0 / мес** (Supabase Cloud Free Tier в EU-регионе + Resend/Brevo Free SMTP + Expo Push)  
> **Авторизация:** Email + OTP-код / пароль (Supabase Auth) + локальная биометрия/PIN на устройстве  
> **Модель доступа:** Глобальный админ (`super_admin`) → Рабочие пространства адвокатов (`workspaces`) → Инвайты клиентов (`workspace_invites`)  
> **Синхронизация и чат:** REST API (PostgREST) + обновление по Push-уведомлениям и pull-to-refresh (без WebSockets)  
> **Организация кода:** Монорепозиторий — папка `backend/` внутри текущего репозитория

---

## 1. Общая архитектура и бесплатная инфраструктура (Этап 1)

### 1.1. Бесплатный стек для тестов, настройки и пилота ($0/мес)

| Компонент | Сервис (Free Tier) | Лимиты бесплатного тарифа | Ограничения и как их закрываем |
| :--- | :--- | :--- | :--- |
| **БД, Auth, REST API, Edge Functions** | **Supabase Cloud Free** (регион `eu-central-1`, Frankfurt) | 500 MB PostgreSQL, 50 000 MAU, 500 000 вызовов Edge Functions/мес | **Автопауза через 7 дней неактивности** — для тестов допустимо (пробуждается в 1 клик в Dashboard); при выходе в прод — переход на Pro ($25/мес) или self-hosted VPS. |
| **Локальная разработка** | **Supabase CLI + Docker** | Без ограничений, локальный Postgres + Inbucket (перехват писем) | Все миграции, RLS и Edge Functions сначала тестируются локально бесплатно. |
| **Отправка Email (OTP и инвайты)** | **Resend Free** *(или Brevo Free)* как Custom SMTP в Supabase Auth | Resend: 3 000 писем/мес (100/день); Brevo: 300 писем/день | Встроенный SMTP Supabase ограничен ~2 письмами/час, поэтому сразу подключаем бесплатный Custom SMTP. |
| **Push-уведомления** | **Expo Push Service** (`expo-notifications`) | Бесплатно (без оплаты за количество пушей) | Работает поверх APNs и FCM. |
| **Планировщик (напоминания)** | **`pg_cron` + `pg_net`** в Supabase *(или GitHub Actions cron)* | Входит в бесплатный тариф | Раз в 30 мин вызывает Edge Function `hearing-reminders` с секретным заголовком. |
| **Хранение документов** | **Google Drive адвоката** | Бесплатно (файлы не хранятся на нашем сервере) | В БД хранятся только ссылки `https://drive.google.com/...`. |

### 1.2. Схема взаимодействия

```mermaid
flowchart TB
    subgraph Admin["Глобальный админ (super_admin)"]
        AdminTool["CLI-скрипт / Админ-экран"]
    end

    subgraph Mobile["Expo / React Native App (iOS & Android)"]
        LawyerApp["Интерфейс Адвоката\n(свой workspace_id)"]
        ClientApp["Интерфейс Клиента\n(привязан по инвайту к workspace_id)"]
        PushSDK["expo-notifications"]
        Secure["expo-secure-store + Biometrics"]
    end

    subgraph Supabase["Supabase Cloud Free (EU — Frankfurt)"]
        Auth["Supabase Auth\n(Email OTP / Password)"]
        API["PostgREST API\n(HTTPS + JWT)"]
        DB[("PostgreSQL\nStrict Multi-Tenant RLS\n+ Composite FK\n+ Triggers")]
        Hooks["Database Webhooks\n+ pg_cron"]
        Edge["Edge Functions (Deno/TS)\n- admin-create-workspace\n- admin-manage-workspace\n- invite-client / accept-invite\n- manage-client-access\n- delete-own-account\n- send-push / hearing-reminders"]
    end

    subgraph External["Бесплатные внешние сервисы"]
        SMTP["Resend / Brevo SMTP\n(OTP + Инвайты)"]
        ExpoPush["Expo Push Service"]
        GDrive["Google Drive (ссылки)"]
    end

    AdminTool -->|JWT super_admin| Edge
    LawyerApp -->|REST + JWT| API
    ClientApp -->|REST + JWT| API
    LawyerApp -->|Invite / Block| Edge
    ClientApp -->|Accept Invite| Edge
    Auth --> SMTP
    Edge --> SMTP
    API --> DB
    DB --> Hooks --> Edge
    Edge -->|Нейтральный текст| ExpoPush --> PushSDK
```

### 1.3. Ключевые архитектурные принципы
1. **Абсолютная изоляция рабочих пространств (Tenant Isolation):**
   - Каждый адвокат работает в собственном `workspace_id`. Между базами разных адвокатов нет никаких пересечений.
   - Изоляция обеспечивается **на двух уровнях одновременно**:
     1. **Уровень схемы БД:** составные внешние ключи `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)` — невозможно даже программно привязать клиента одного адвоката к делу, чату или счёту другого адвоката.
     2. **Уровень доступа (PostgreSQL RLS):** каждый SQL-запрос проверяет активное членство `auth.uid()` в `workspace_members` и активность самого `workspace`.
2. **Защита адвокатской тайны (в том числе от глобального админа):**
   - `super_admin` управляет только созданием/блокировкой рабочих пространств (`workspaces`) и регистрацией адвокатов. Через клиентский API у `super_admin` **нет доступа** к делам, заметкам, сообщениям и счетам адвокатов.
   - Приватные заметки адвоката вынесены в отдельную таблицу `case_notes` (так как RLS фильтрует строки, а не колонки) с полным запретом доступа для `client`.
3. **Soft Delete везде:** физическое удаление (`DELETE`) запрещено RLS-политиками; используется архивация (`is_active = false`, `deleted_at = now()`).

---

## 2. Структура репозитория (`backend/`)

```text
my-lawyer/
├── src/
│   ├── lib/
│   │   └── supabase.ts                    # Supabase клиент + SecureStore adapter
│   ├── types/
│   │   └── database.types.ts              # Автогенерируемые TS-типы из PostgreSQL
│   └── ...
├── backend/
│   ├── scripts/
│   │   └── create-workspace.ts            # CLI-утилита для глобального админа (Этап 1)
│   └── supabase/
│       ├── config.toml                    # Конфигурация Supabase CLI (local dev, auth)
│       ├── seed.sql                       # Тестовые данные (2 изолированных адвоката + клиенты)
│       ├── migrations/
│       │   ├── 0001_init_schema.sql       # Таблицы, enum-типы, составные FK, индексы
│       │   ├── 0002_rls_policies.sql      # Multi-tenant RLS-политики и helper-функции
│       │   ├── 0003_triggers_timeline.sql # Триггеры updated_at и автозапись timeline_events
│       │   └── 0004_webhooks_and_cron.sql # Webhooks для push и pg_cron для напоминаний
│       └── functions/
│           ├── _shared/
│           │   ├── supabase-admin.ts      # Service role клиент
│           │   ├── auth-guard.ts          # Проверка JWT, роли, workspace и super_admin
│           │   └── expo-push.ts           # Отправка в Expo Push API + очистка битых токенов
│           ├── admin-create-workspace/    # [super_admin] Создать рабочее пространство и адвоката
│           ├── admin-manage-workspace/    # [super_admin] Приостановить / восстановить workspace
│           ├── invite-client/             # [lawyer] Создать инвайт клиенту в свой workspace
│           ├── accept-invite/             # [client] Принять инвайт по коду/ссылке и привязаться
│           ├── manage-client-access/      # [lawyer] Заблокировать / восстановить клиента в workspace
│           ├── delete-own-account/        # [any] Закрыть собственный аккаунт (Apple 5.1.1(v))
│           ├── send-push/                 # [webhook] Отправка нейтральных Expo Push
│           └── hearing-reminders/         # [cron] Напоминания о заседаниях и задачах
├── SPECIFICATION.md
└── BACKEND_SPECIFICATION.md
```

---

## 3. Схема базы данных (PostgreSQL, Multi-Tenant)

### 3.1. Enum-типы

```sql
CREATE TYPE workspace_role AS ENUM ('lawyer', 'client');
CREATE TYPE invite_status AS ENUM ('pending', 'accepted', 'revoked', 'expired');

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

### 3.2. Таблицы ядра (Мульти-тенантность, роли и инвайты)

#### 1. `profiles` — Глобальные профили пользователей (1:1 с `auth.users`)
| Поле | Тип | Описание |
| :--- | :--- | :--- |
| `id` | `uuid PK REFERENCES auth.users(id)` | ID пользователя |
| `email` | `text NOT NULL` | Email (логин и доступ к Google Drive) |
| `full_name` | `text NOT NULL` | ФИО или название компании |
| `phone` | `text` | Контактный телефон |
| `is_super_admin` | `boolean NOT NULL DEFAULT false` | Флаг глобального админа (меняется только через SQL/service_role) |
| `certificate_number` | `text` | Номер свидетельства адвоката |
| `certificate_date` | `text` | Дата выдачи свидетельства |
| `certificate_issued_by` | `text` | Орган выдачи свидетельства |
| `is_active` | `boolean NOT NULL DEFAULT true` | Глобальная активность аккаунта |
| `deleted_at` | `timestamptz` | Метка Soft Delete |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Дата создания |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Дата обновления |

#### 2. `workspaces` — Изолированные рабочие пространства адвокатов
| Поле | Тип | Описание |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | Идентификатор рабочего пространства |
| `owner_id` | `uuid NOT NULL REFERENCES profiles(id)` | Главный адвокат пространства |
| `title` | `text NOT NULL` | Название кабинета / ФИО адвоката |
| `contact_phone` | `text` | Телефон адвоката для кнопки быстрого звонка |
| `default_iban` | `text` | IBAN по умолчанию для счетов |
| `is_active` | `boolean NOT NULL DEFAULT true` | Если `false` — пространство приостановлено админом |
| `created_by` | `uuid REFERENCES profiles(id)` | Какой `super_admin` создал пространство |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Дата создания |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Дата обновления |

#### 3. `workspace_members` — Привязка пользователей к рабочим пространствам
> **Ключевая таблица изоляции.** Разделяет пользователей и рабочие пространства: даже если один и тот же человек (один email) когда-либо станет клиентом двух разных адвокатов, его данные в Workspace A и Workspace B полностью изолированы.

| Поле | Тип | Описание |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | ID членства |
| `workspace_id` | `uuid NOT NULL REFERENCES workspaces(id)` | Рабочее пространство |
| `user_id` | `uuid NOT NULL REFERENCES profiles(id)` | Пользователь |
| `role` | `workspace_role NOT NULL` | `'lawyer'` или `'client'` |
| `is_active` | `boolean NOT NULL DEFAULT true` | Доступ к этому workspace (адвокат может блокировать/восстанавливать) |
| `invited_by` | `uuid REFERENCES profiles(id)` | Кто пригласил |
| `joined_at` | `timestamptz NOT NULL DEFAULT now()` | Дата присоединения |
| `deleted_at` | `timestamptz` | Метка Soft Delete |
| **Constraint** | `UNIQUE (workspace_id, user_id)` | Используется для составных FK в доменных таблицах |

#### 4. `workspace_invites` — Приглашения клиентов от адвоката
| Поле | Тип | Описание |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | ID инвайта |
| `workspace_id` | `uuid NOT NULL REFERENCES workspaces(id)` | В какое пространство приглашается клиент |
| `invited_by` | `uuid NOT NULL REFERENCES profiles(id)` | Адвокат, создавший инвайт |
| `invite_code` | `text NOT NULL UNIQUE` | Одноразовый код приглашения (напр. `ML-8K4P-2X9Q`) |
| `client_email` | `text NOT NULL` | Email приглашённого клиента (привязка к конкретному email) |
| `client_name` | `text NOT NULL` | ФИО / название клиента (предзаполняется адвокатом) |
| `client_phone` | `text` | Телефон клиента (опционально) |
| `status` | `invite_status NOT NULL DEFAULT 'pending'` | `pending`, `accepted`, `revoked`, `expired` |
| `expires_at` | `timestamptz NOT NULL` | Срок действия (по умолчанию +7 дней) |
| `accepted_by` | `uuid REFERENCES profiles(id)` | Кто активировал инвайт |
| `accepted_at` | `timestamptz` | Время активации |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Дата создания |

#### 5. `device_push_tokens` — Токены устройств для Expo Push
| Поле | Тип | Описание |
| :--- | :--- | :--- |
| `id` | `uuid PK DEFAULT gen_random_uuid()` | ID записи |
| `user_id` | `uuid NOT NULL REFERENCES profiles(id)` | Пользователь |
| `expo_push_token` | `text NOT NULL UNIQUE` | Токен `ExponentPushToken[...]` |
| `platform` | `text NOT NULL CHECK (platform IN ('ios', 'android'))` | Платформа |
| `is_active` | `boolean NOT NULL DEFAULT true` | Активен ли токен |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Последнее обновление |

---

### 3.3. Доменные таблицы (все строго привязаны к `workspace_id`)

> **Гарантия отсутствия пересечений:** во всех клиентских таблицах (`cases`, `tasks`, `proposals`, `invoices`, `messages`) задаётся составной внешний ключ:  
> `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`  
> Это делает невозможным на уровне БД создание дела, задачи, счёта или сообщения с `client_id` из чужого рабочего пространства.

#### 6. `cases` — Дела (публичная часть, БЕЗ приватных заметок)
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `case_number` (`text NOT NULL`), `title` (`text NOT NULL`), `description` (`text`)
- `case_type` (`case_type NOT NULL`), `status` (`case_status NOT NULL DEFAULT 'active'`)
- `public_case_state` (`text NOT NULL DEFAULT ''`), `public_state_updated_at` (`timestamptz NOT NULL DEFAULT now()`)
- `google_drive_folder_url` (`text`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`
- `UNIQUE (workspace_id, id)` — для составного FK из дочерних таблиц (`case_notes`, `case_documents`, `hearings`).

#### 7. `case_notes` — Внутренние заметки адвоката (ТОЛЬКО `lawyer`)
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid NOT NULL`), `author_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `content` (`text NOT NULL`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 8. `case_documents` — Ссылки на документы дела в Google Drive
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `title` (`text NOT NULL`), `doc_type` (`text NOT NULL`), `drive_url` (`text NOT NULL`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`

#### 9. `hearings` — Судебные заседания
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `hearing_type` (`text`), `starts_at` (`timestamptz NOT NULL`), `ends_at` (`timestamptz`)
- `court_name` (`text NOT NULL`), `court_address` (`text`), `courtroom` (`text`), `judge` (`text`)
- `format` (`hearing_format NOT NULL DEFAULT 'in_person'`), `video_conference_url` (`text`)
- `status` (`hearing_status NOT NULL DEFAULT 'scheduled'`), `note` (`text`)
- `reminder_sent_24h` (`boolean NOT NULL DEFAULT false`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 10. `tasks` — Задачи и сроки
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `case_id` (`uuid`), `client_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `FOREIGN KEY (workspace_id, case_id) REFERENCES cases(workspace_id, id)`
- `title` (`text NOT NULL`), `description` (`text`), `due_date` (`timestamptz`)
- `priority` (`task_priority NOT NULL DEFAULT 'normal'`)
- `visibility` (`task_visibility NOT NULL DEFAULT 'client'`)
- `status` (`task_status NOT NULL DEFAULT 'todo'`), `proposed_by_client` (`boolean NOT NULL DEFAULT false`)
- `reminder_sent` (`boolean NOT NULL DEFAULT false`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 11. `services_catalog` — Прайс-лист услуг адвоката
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL REFERENCES workspaces(id)`)
- `title` (`text NOT NULL`), `description` (`text NOT NULL DEFAULT ''`)
- `category` (`service_category NOT NULL`), `subcategory` (`text`)
- `price` (`numeric(12,2) NOT NULL CHECK (price >= 0)`), `price_note` (`text`), `sort_order` (`integer NOT NULL DEFAULT 0`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`, `updated_at`

#### 12. `proposals` — Индивидуальные коммерческие предложения
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`), `case_id` (`uuid`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `title` (`text NOT NULL`), `items` (`jsonb NOT NULL DEFAULT '[]'`), `total_amount` (`numeric(12,2) NOT NULL CHECK (total_amount >= 0)`), `terms` (`text`)
- `status` (`proposal_status NOT NULL DEFAULT 'draft'`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`, `updated_at`

#### 13. `invoices` — Счета и оплаты
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`), `case_id` (`uuid`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `invoice_number` (`text NOT NULL`), `service_title` (`text NOT NULL`), `description` (`text`)
- `amount` (`numeric(12,2) NOT NULL CHECK (amount >= 0)`), `issued_date` (`date NOT NULL DEFAULT CURRENT_DATE`), `due_date` (`date`)
- `payment_link` (`text`), `iban_details` (`text`), `status` (`invoice_status NOT NULL DEFAULT 'draft'`), `paid_at` (`timestamptz`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `deleted_at` (`timestamptz`), `created_at`, `updated_at`

#### 14. `messages` — Чат клиента и адвоката
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL`), `client_id` (`uuid NOT NULL`), `case_id` (`uuid`), `sender_id` (`uuid NOT NULL`)
- `FOREIGN KEY (workspace_id, client_id) REFERENCES workspace_members(workspace_id, user_id)`
- `FOREIGN KEY (workspace_id, sender_id) REFERENCES workspace_members(workspace_id, user_id)`
- `body` (`text NOT NULL CHECK (length(trim(body)) > 0)`), `read_at` (`timestamptz`)
- `is_active` (`boolean NOT NULL DEFAULT true`), `created_at`

#### 15. `timeline_events` — Лента изменений
- `id` (`uuid PK`), `workspace_id` (`uuid NOT NULL REFERENCES workspaces(id)`), `client_id` (`uuid`), `case_id` (`uuid`)
- `event_type` (`timeline_event_type NOT NULL`), `title` (`text NOT NULL`), `description` (`text`)
- `lawyer_only` (`boolean NOT NULL DEFAULT false`), `created_at`

---

## 4. Безопасность и Multi-Tenant RLS

### 4.1. Helper-функции PostgreSQL (`SECURITY DEFINER`, `STABLE`)
Все RLS-политики опираются на 3 функции, которые проверяют и активность пользователя, и активность рабочего пространства:

```sql
-- Является ли текущий пользователь активным адвокатом указанного workspace
CREATE FUNCTION is_workspace_lawyer(p_workspace_id uuid) RETURNS boolean ...
  -- EXISTS в workspace_members (workspace_id = p_workspace_id, user_id = auth.uid(), role = 'lawyer', is_active = true)
  -- AND EXISTS в workspaces (id = p_workspace_id, is_active = true)
  -- AND EXISTS в profiles (id = auth.uid(), is_active = true)

-- Является ли текущий пользователь активным клиентом указанного workspace
CREATE FUNCTION is_workspace_client(p_workspace_id uuid) RETURNS boolean ...
  -- EXISTS в workspace_members (workspace_id = p_workspace_id, user_id = auth.uid(), role = 'client', is_active = true)
  -- AND EXISTS в workspaces (id = p_workspace_id, is_active = true)
  -- AND EXISTS в profiles (id = auth.uid(), is_active = true)

-- Является ли текущий пользователь глобальным админом
CREATE FUNCTION is_super_admin() RETURNS boolean ...
  -- EXISTS в profiles (id = auth.uid(), is_super_admin = true, is_active = true)
```

> **Почему это надёжно:**
> - Адвокат А вызывает `SELECT * FROM cases` → `is_workspace_lawyer(cases.workspace_id)` возвращает `true` **только** для строк Workspace А. Строки Workspace Б физически невидимы.
> - Если глобальный админ приостанавливает `workspaces.is_active = false`, функции мгновенно начинают возвращать `false` для всех участников этого пространства.
> - Если адвокат блокирует клиента (`workspace_members.is_active = false`), клиент мгновенно теряет доступ к этому пространству (при этом его доступ в другом пространстве, если он есть, не затрагивается).

### 4.2. Матрица RLS-политик

| Таблица | `super_admin` | `lawyer` (в своём `workspace_id`) | `client` (в своём `workspace_id`) | `DELETE` |
| :--- | :--- | :--- | :--- | :---: |
| `workspaces` | `SELECT` всех пространств (создание/изменение через Edge Functions) | `SELECT`, `UPDATE` своего workspace | `SELECT` своего workspace (телефон адвоката) | Запрещён |
| `workspace_members` | `SELECT` всех (только метаданные членства) | `SELECT` участников своего workspace | `SELECT` свои записи и запись адвоката своего workspace | Запрещён |
| `workspace_invites` | ❌ Нет доступа | `SELECT`, `UPDATE(status='revoked')` своего workspace (создание через `invite-client`) | ❌ Нет прямого доступа (активация через `accept-invite`) | Запрещён |
| `profiles` | `SELECT` профилей адвокатов | `SELECT` профилей участников своего workspace; `UPDATE` своего профиля | `SELECT` свой профиль и профиль своего адвоката; `UPDATE` своих `full_name`, `phone` | Запрещён |
| `cases` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | `SELECT` только где `client_id = auth.uid() AND is_active = true` | Запрещён |
| `case_notes` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | ❌ **Полный запрет (0 строк)** | Запрещён |
| `case_documents` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | `SELECT` по своим активным делам | Запрещён |
| `hearings` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | `SELECT` по своим активным делам | Запрещён |
| `tasks` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | `SELECT` (`client_id = auth.uid() AND visibility = 'client' AND is_active = true`); `INSERT` только предложений (`proposed_by_client = true`, `status = 'pending_approval'`, `visibility = 'client'`) | Запрещён |
| `services_catalog` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | `SELECT` активных услуг своего workspace | Запрещён |
| `proposals` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | `SELECT` (`client_id = auth.uid() AND status != 'draft'`); `UPDATE` только `sent -> accepted/declined` | Запрещён |
| `invoices` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE` своего workspace | `SELECT` (`client_id = auth.uid() AND status != 'draft' AND is_active = true`) | Запрещён |
| `messages` | ❌ **Нет доступа** | `SELECT`, `INSERT`, `UPDATE(read_at)` своего workspace | `SELECT` своего диалога; `INSERT` (`client_id = auth.uid() AND sender_id = auth.uid()`); `UPDATE(read_at)` чужих сообщений | Запрещён |
| `timeline_events` | ❌ **Нет доступа** | `SELECT` своего workspace | `SELECT` (`client_id = auth.uid() AND lawyer_only = false`) | Запрещён |

---

## 5. Жизненный цикл: Глобальный админ → Адвокат → Инвайты клиентов

### 5.1. Создание рабочего пространства адвоката (`Edge Function: admin-create-workspace`)
- **Кто вызывает:** только `super_admin` (на Этапе 1 — через CLI-скрипт `backend/scripts/create-workspace.ts` или HTTP-запрос с JWT админа, без отдельной веб-панели).
- **Вход:** `{ workspace_title, lawyer_full_name, lawyer_email, lawyer_phone?, certificate_number?, certificate_date?, certificate_issued_by? }`.
- **Что происходит (транзакционно на сервере через `service_role`):**
  1. Проверка `profiles.is_super_admin = true` у вызывающего.
  2. Создание (или поиск существующего) `auth.users` по `lawyer_email`.
  3. Создание/обновление `profiles` (с данными свидетельства адвоката).
  4. Создание нового `workspaces` (`owner_id = lawyer.id`, `created_by = admin.id`, `is_active = true`).
  5. Создание записи `workspace_members (workspace_id, user_id = lawyer.id, role = 'lawyer', is_active = true)`.
  6. Отправка адвокату письма со входом (OTP / ссылка установки пароля).
  7. Возврат `{ workspace_id, lawyer_id }`.

### 5.2. Приостановка / восстановление пространства (`Edge Function: admin-manage-workspace`)
- **Кто вызывает:** только `super_admin`.
- **Вход:** `{ workspace_id, action: 'suspend' | 'restore' }`.
- Меняет `workspaces.is_active`. При `suspend` доступ в это пространство мгновенно закрывается для адвоката и всех его клиентов через RLS.

### 5.3. Система инвайтов клиентов (`invite-client` → `accept-invite`)
Публичная саморегистрация без инвайта в системе **отключена**. Клиент попадает к конкретному адвокату исключительно по его инвайту:

1. **Создание инвайта (`Edge Function: invite-client`):**
   - **Кто вызывает:** авторизованный `lawyer`.
   - **Вход:** `{ workspace_id, client_name, client_email, client_phone? }`.
   - **Логика:**
     1. Проверка `is_workspace_lawyer(workspace_id)`.
     2. Проверка, что клиент с таким `client_email` ещё не активен в этом `workspace_id`.
     3. Генерация уникального читаемого кода (напр. `ML-7K9P-2X4Q`), запись в `workspace_invites` со сроком жизни 7 дней (`status = 'pending'`).
     4. Отправка письма на `client_email` через SMTP (Resend/Brevo) с кодом приглашения и deep-link `mylawyer://invite?code=ML-7K9P-2X4Q`.
     5. Возврат `{ invite_id, invite_code, expires_at }` — адвокат при желании может также переслать код клиенту в мессенджере.

2. **Принятие инвайта клиентом (`Edge Function: accept-invite`):**
   - **Сценарий в приложении:**
     1. Клиент на экране входа выбирает «У мене є код запрошення» (или открывает deep-link), вводит `invite_code` и свой `email`.
     2. Клиент подтверждает владение `email` через 6-значный OTP-код (`signInWithOtp` / `verifyOtp`) и получает JWT.
     3. Приложение вызывает `accept-invite` с `{ invite_code }`.
   - **Логика `accept-invite`:**
     1. Находит инвайт по `invite_code`, проверяет `status = 'pending'`, `expires_at > now()`, `workspaces.is_active = true`.
     2. Проверяет, что `lower(invite.client_email) = lower(auth_user.email)` (защита от перехвата чужого инвайта!).
     3. Создаёт/обновляет `profiles` (подставляя `client_name`, `client_phone` из инвайта, если профиль новый).
     4. Создаёт запись в `workspace_members (workspace_id, user_id, role = 'client', invited_by = invite.invited_by, is_active = true)`.
     5. Обновляет инвайт: `status = 'accepted'`, `accepted_by = user_id`, `accepted_at = now()`.
     6. Пишет системное событие в `timeline_events` (`lawyer_only = true`: «Клієнт прийняв запрошення»).
     7. Возвращает `{ workspace_id, role: 'client' }`.

3. **Отзыв инвайта / блокировка клиента:**
   - Неиспользованный инвайт адвокат отзывает напрямую (`UPDATE workspace_invites SET status = 'revoked'`).
   - Уже подключённого клиента адвокат блокирует/восстанавливает через `Edge Function: manage-client-access` (`workspace_members.is_active = false/true` + отзыв push-токенов для этого workspace).

### 5.4. Вход в приложение и определение рабочего пространства
- После входа по Email + OTP/пароль приложение запрашивает `GET workspace_members?select=workspace_id,role,workspaces(title,contact_phone)&is_active=eq.true`.
- Если у пользователя 1 активное пространство (99% случаев на MVP) — оно выбирается автоматически, и приложение открывает интерфейс `lawyer` или `client`.
- Если у пользователя >1 активного пространства (например, клиент работает с двумя разными адвокатами) — показывается компактный экран выбора кабинета; выбранный `workspace_id` передаётся во все запросы.
- Для повторного входа на устройстве сессия хранится в `expo-secure-store` и защищается биометрией / PIN (`expo-local-authentication`).

### 5.5. Удаление собственного аккаунта (`Edge Function: delete-own-account`, Apple 5.1.1(v))
- Помечает `profiles.is_active = false`, `deleted_at = now()`, деактивирует все записи в `workspace_members` и `device_push_tokens`, блокирует вход в `auth.users`. Юридический архив дел и счетов сохраняется у адвоката по политике Soft Delete.

---

## 6. REST API и синхронизация без WebSockets

Все CRUD-операции выполняются через `@supabase/supabase-js` (PostgREST) + **TanStack Query**:
- **Фильтрация по `workspace_id`:** клиент всегда передаёт `.eq('workspace_id', activeWorkspaceId)` (это ускоряет работу индексов, а RLS выступает жёсткой страховкой безопасности).
- **Обновление данных и чата без WebSockets:**
  1. Автоматический refetch при фокусе экрана и возврате приложения из фона (`AppState -> active`).
  2. Pull-to-refresh на всех списках и в чате.
  3. При получении Push в foreground (`Notifications.addNotificationReceivedListener`) — автоматическая инвалидация соответствующего ключа React Query (`messages`, `cases`, `hearings`, `tasks`, `invoices`, `timeline`).
- **Автозапись ленты (`timeline_events`):** выполняется триггерами PostgreSQL при обновлении `cases.public_case_state`, создании/изменении `hearings`, `tasks`, `invoices`, `case_notes`.

---

## 7. Push-уведомления и защита адвокатской тайны

- **Триггеры:** Database Webhooks на `messages`, `cases`, `hearings`, `tasks`, `proposals`, `invoices` → Edge Function `send-push` → Expo Push Service.
- **Напоминания:** `pg_cron` + `pg_net` каждые 30 минут → Edge Function `hearing-reminders` (заседания за 24ч, дедлайны задач).
- **Конфиденциальность:** в тексте push-уведомлений **запрещены** ФИО, номера дел, суммы, названия судов и тексты сообщений. Используются только нейтральные формулировки (*«Нове повідомлення у додатку „Мій адвокат“»*, *«Оновлено стан вашої справи»*, *«Оновлення у розкладі засідань»*, *«Статус оплати оновлено»*) + минимальный `data` (`{ type, workspaceId, entityId }`).

---

## 8. Поэтапный план реализации

1. **Этап 1 — Бесплатная среда и схема БД:**
   - Создать бесплатный проект в Supabase Cloud (EU Frankfurt) + подключить бесплатный SMTP (Resend/Brevo).
   - Инициализировать `backend/supabase/` и написать миграции:
     - `0001_init_schema.sql` (таблицы, `workspace_members`, `workspace_invites`, составные FK, индексы),
     - `0002_rls_policies.sql` (строгая изоляция пространств + запрет `case_notes` клиенту + изоляция `super_admin` от клиентских дел),
     - `0003_triggers_timeline.sql`,
     - `seed.sql` (2 разных адвоката с отдельными клиентами для проверки отсутствия пересечений).
   - Провести тест изоляции RLS: убедиться, что Адвокат 1 не видит ни одной строки Адвоката 2, а Клиент 1 не видит `case_notes` и данные Клиента 2.
2. **Этап 2 — Edge Functions управления доступом и инвайтами:**
   - Реализовать `admin-create-workspace`, `admin-manage-workspace`, `invite-client`, `accept-invite`, `manage-client-access`, `delete-own-account` + CLI-скрипт `backend/scripts/create-workspace.ts`.
   - Подключить авторизацию в Expo-приложении (`@supabase/supabase-js`, `expo-secure-store`, `expo-local-authentication`) и экран активации инвайта.
3. **Этап 3 — Перевод экранов с моков на реальный REST API:**
   - Сгенерировать `src/types/database.types.ts`, подключить `@tanstack/react-query`, перевести дела, заметки, заседания, задачи, прайс, счета, чат и ленту с `mock-data.ts` на Supabase.
4. **Этап 4 — Push-уведомления и напоминания:**
   - Подключить `expo-notifications`, регистрацию `device_push_tokens`, Edge Functions `send-push` и `hearing-reminders`, Database Webhooks и `pg_cron`.
5. **Этап 5 — Аудит безопасности и готовность к продакшену:**
   - Проверка Supabase Security Advisor, тест Soft Delete и удаления аккаунта (Apple 5.1.1(v)), план перехода с Free Tier на Pro/VPS при запуске коммерческой эксплуатации.
