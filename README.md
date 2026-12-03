# «Мій адвокат»

Мобільний застосунок особистого кабінету клієнта та адвоката (iOS & Android на **Expo / React Native**), мульти-тенантний бекенд на **Supabase** та легка веб-адмінка **Super Admin**.

---

## Склад репозиторію

- **`src/`** — мобільний застосунок (Expo SDK 58, Expo Router, React Native 0.88, TypeScript, `@supabase/supabase-js`, `@tanstack/react-query`, `expo-secure-store`, `expo-local-authentication`).
- **`backend/`** — міграції PostgreSQL (`0001`–`0004`), 8 Deno Edge Functions, `seed.sql`, SQL-тест ізоляції RLS та CLI-скрипт `create-workspace.mjs`.
- **`admin-web/`** — окрема статична веб-адмінка Super Admin (HTML + CSS + ES Modules у стилі **shadcn/ui**) для керування воркспейсами, адвокатами та повторною відправкою OTP.

---

## Документація

- **[SPECIFICATION.md](SPECIFICATION.md)** — функціональна специфікація, ролі, модулі, екрани та статус реалізації.
- **[BACKEND_SPECIFICATION.md](BACKEND_SPECIFICATION.md)** — архітектура бекенду, схема 15 таблиць PostgreSQL, Multi-Tenant RLS, Edge Functions та потоки онбордингу.
- **[BACKEND_GUIDE.md](BACKEND_GUIDE.md)** — операційний гайд по розгорнутому проєкту Supabase Cloud, Resend SMTP, веб-адмінці та командам деплою.
- **[backend/README.md](backend/README.md)** — інструкція розгортання бекенду в Supabase Cloud та локально через Docker.

---

## Швидкий старт

### 1. Мобільний застосунок (Expo)

1. Встановіть залежності:
   ```bash
   npm install
   ```
2. Створіть `.env.local` у корені проєкту на основі [.env.example](.env.example):
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
   ```
3. Запустіть Metro Bundler:
   ```bash
   npx expo start -c --max-workers 1
   ```
4. Перевірка коду:
   ```bash
   npx expo lint
   npx tsc --noEmit
   ```

### 2. Веб-адмінка Super Admin (`admin-web/`)

```bash
npx serve admin-web
```

### 3. Деплой міграцій та Edge Functions у Supabase Cloud

```bash
npx supabase login --token <your_token>
npx supabase link --project-ref <your-project-ref> --workdir backend
npx supabase db push --remote --workdir backend
npx supabase functions deploy --workdir backend
```
