# Звіт звірки функціоналу зі специфікацією («Мій адвокат»)

**Дата перевірки:** 2026-12-12  
**Перевірені документи:** `SPECIFICATION.md`, `BACKEND_SPECIFICATION.md`  
**Охоплення:** мобільний застосунок (`src/`), бекенд Supabase (`backend/supabase/`), веб-адмінка Super Admin (`mylawyeradmin`)

---

## 1. Функціонал зі специфікації, який НЕ реалізовано в UI

1. **Комерційні пропозиції (`proposals` / КП — Модуль 8):**
   - У специфікації описано створення індивідуальних КП (`items`, `total_amount`, `terms`) та їх прийняття/відхилення клієнтом через RPC `respond_to_proposal`.
   - **Факт:** Таблиця та RPC існують у БД і в `src/types/database.types.ts`, але в мобільному застосунку повністю відсутні запити в `src/context/app-data-context.tsx`, мапери та будь-які екрани КП.

2. **Окремий екран / вкладка «Рахунки» (`InvoicesScreen` — Розділ 4):**
   - Специфікація перелічує верхньорівневий екран `InvoicesScreen`.
   - **Факт:** Окремого екрана або вкладки «Рахунки» немає — рахунки доступні лише всередині конкретної справи (`src/components/screens/cases/case-invoices-screen.tsx`).

3. **Внутрішні завдання адвоката (`visibility: 'internal'` — Модуль 5):**
   - У `task-detail-screen.tsx` та `case-task-detail-screen.tsx` є відображення бейджа `task.isInternal`, але у формах створення (`create-task-screen.tsx`, `add-case-task-screen.tsx`) немає перемикача `internal` / `client`, а в `app-data-context.tsx` жорстко передається `visibility: "client"`.

4. **Поля зі специфікації, відсутні у формах та картках UI:**
   - **Справи:** `description` (опис справи) та `google_drive_folder_url` (окреме посилання на папку Google Drive справи є в БД і контексті, але не відображається і не редагується на екранах; замість цього папки додаються як елементи списку в `case_documents`).
   - **Завдання:** `description` (опис) та `priority` (`low`, `normal`, `high`) — відсутні в `mappers.ts` та формах.
   - **Судові засідання:** `note` (примітка) — відсутнє в `mappers.ts` та `add-hearing-screen.tsx`.
   - **Рахунки:** статус `draft` (чернетка, видима лише адвокату) та поле `description` — у `mappers.ts` `draft` мапиться у `"Виставлено"`, створити чернетку з UI не можна.
   - **Каталог послуг:** поле `subcategory` (підкатегорія) відсутнє у формі створення (`create-service-screen.tsx`).

5. **Нагадування за 24 години (`hearing-reminders`):**
   - Залишається нереалізованим (як і зазначено в Етапі 4), тоді як частина Push-сповіщень (`expo-notifications` + `send-push`) уже реалізована.

---

## 2. Розбіжності в бізнес-логіці, статусах та архітектурі

| Область | У специфікації | У реальному коді |
| :--- | :--- | :--- |
| **Статуси справ** | 3 статуси: `active` (В провадженні), `suspended` (Зупинено), `completed` (Завершено) | 2 статуси (`0006_case_status_open_closed.sql`, `mappers.ts`): `open` (**Відкрита**) та `closed` (**Закрита** / архів). |
| **Статуси завдань** | `pending_approval`, `todo`, `in_progress`, `done`, `rejected` | Додано **`draft` (Чернетка)** (`0023`, `0024`); `todo` і `in_progress` об'єднані в UI в один статус **«Активна»**. |
| **Категорії послуг** | Фіксований enum `service_category` (4 значення) | Довільні (кастомні) категорії послуг (`0013_custom_service_categories.sql`, `addServiceCategory`). |
| **Політика Soft Delete** | «Фізичне видалення даних заборонено всюди» | Для `super_admin` додано **фізичне видалення** воркспейсів (`admin-manage-workspace` → `action: "delete"`) та користувачів (`admin-manage-user` → `action: "delete"` + видалення з Auth). |
| **Навігація (вкладки)** | 8 екранів у списку, включно з `MessagesScreen` та `InvoicesScreen` | Нижня панель (`tab-bar.tsx`): 5 вкладок для адвоката (`Головна`, `Справи`, `Клієнти`, `Послуги`, `Завдання`) і 4 для клієнта (без `Клієнти`). Чати відкриваються з хедера, а не з нижньої панелі. |
| **Відкриття документів Drive** | `expo-web-browser` або Google Drive | Використовується `Linking.openURL` у `case-docs-screen.tsx` (хоча `expo-web-browser` встановлено). |
| **Веб-адмінка Super Admin** | Папка `admin-web/` у монорепозиторії | Винесена в окремий репозиторій `mylawyeradmin` (деплой на Netlify); папки `admin-web/` у `my-lawyer` немає. |
| **Кількість міграцій і функцій** | 4 міграції (`0001`–`0004`), 8 Edge Functions | **25 міграцій** (`0001`–`0025`) та **11 Edge Functions** (додано `admin-manage-user`, `password-reset`, `send-push`). |

---

## 3. Виявлені баги та технічні недоліки (ВИПРАВЛЕНО)

- [x] **`send-push` не враховував мульти-клієнтські справи (`case_clients`) та чернетки завдань (`status = 'draft'`):**
  - **Було:** При оновленні стану справи або засідання push надсилався лише `cases.client_id` (співклієнти з `case_clients` не отримували сповіщення). При `INSERT` у `tasks` не пропускався `status === "draft"`, а перехід `draft → pending_approval` (`UPDATE`) не оброблявся.
  - **Виправлено в `backend/supabase/functions/send-push/index.ts`:** додано helper `getCaseClientIds` для вибірки всіх клієнтів справи з `case_clients`, пропуск `status === "draft"` на `INSERT`, обробку `UPDATE` (`draft → pending_approval`) та дедуплікацію отримувачів. *(Примітка: потрібно задеплоїти оновлену Edge Function `send-push` на Supabase.)*
- [x] **Хардкод мок-значень у формі створення рахунку:**
  - **Було:** У `src/components/screens/cases/create-invoice-screen.tsx` поля `amount` та `serviceTitle` за замовчуванням ініціалізувалися значеннями `"12000"` і `"Представництво інтересів у суді"`.
  - **Виправлено:** Обидва поля ініціалізуються порожнім рядком `""`.
- [x] **Застарілий тип `invite_status` у `src/types/database.types.ts`:**
  - **Було:** Відсутнє значення `"approved"` (додане міграцією `0004`).
  - **Виправлено:** Додано `"approved"` у `Enums.invite_status` та `Constants.public.Enums.invite_status`.

---

## 4. Реалізований функціонал понад специфікацію (варто оновити документацію)

Ці можливості вже реалізовані в коді, але не відображені в `SPECIFICATION.md` / `BACKEND_SPECIFICATION.md`:
- **Мульти-клієнтські справи** (`case_clients`, міграція `0007`).
- **Історія змін стану справи** з редагуванням записів (`case_state_history`, міграції `0014`–`0015`, `case-state-history-screen.tsx`).
- **Приватні мітки адвоката для клієнтів** (`client_private_labels`, міграція `0009`).
- **Редагування повідомлень у чаті** (`edited_at`, міграція `0012`).
- **Шаблони банківських реквізитів (IBAN)** (`bank_templates`, міграція `0017`, `banking-settings-screen.tsx`) та **часткова сума оплати рахунку** (`paid_amount`, міграція `0018`).
- **Експорт судових засідань у календар пристрою** (`expo-calendar`, `src/utils/calendar.ts`).
- **Самостійні завдання без прив'язки до справи** (`standaloneTasks`).
- **Потік скидання пароля** (`password-reset` Edge Function, міграція `0005`, сторінка `reset-password.html` у `mylawyeradmin`).
- **Розширена веб-адмінка** (`admin-manage-user`: `suspend`, `restore`, `delete`, `reset_password`, `edit_user`, `change_email`; `admin-manage-workspace`: `delete`).
- **Реєстрація Push-токенів і `send-push`** (`use-push-notifications.ts`, `send-push/index.ts`) — у специфікації все ще позначені як незапочатковані (Етап 4).
- **Додаткові поля профілю** (`avatar_color_index`, `address`, міграції `0008`, `0016`) та пагінація стрічки подій з `entity_id` і типом `note` (`0010`, `0011`, `0019`).

---

## 5. Платформні / релізні розбіжності

- У `app.json`:
  - `android.package` досі `"com.anonymous.mylawyer"` (потрібен продакшн-ідентифікатор перед публікацією).
  - У секції `ios` відсутній `bundleIdentifier`.
- Відсутній файл `eas.json` у корені проєкту (хоча `extra.eas.projectId` налаштований і в специфікації вказано EAS Build/Update).
- Незначна розбіжність версій: у специфікації React Native `0.88.1`, у `package.json` — `0.88.2`.
