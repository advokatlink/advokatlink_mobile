-- Add optional address column to user profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS address text;
