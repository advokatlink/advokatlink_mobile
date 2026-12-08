-- ============================================================================
-- Migration 0008: Persistent Random Avatar Color Index (1..10) on Profiles
-- ============================================================================
-- Each user in `public.profiles` gets a persistent random `avatar_color_index`
-- between 1 and 10. Existing rows are backfilled with random per-row values,
-- and new rows automatically receive a random 1..10 value via column DEFAULT.
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_color_index smallint;

UPDATE public.profiles
SET avatar_color_index = (floor(random() * 10)::int + 1)
WHERE avatar_color_index IS NULL
   OR avatar_color_index < 1
   OR avatar_color_index > 10;

ALTER TABLE public.profiles
  ALTER COLUMN avatar_color_index SET DEFAULT (floor(random() * 10)::int + 1),
  ALTER COLUMN avatar_color_index SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_profiles_avatar_color_index'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_avatar_color_index
      CHECK (avatar_color_index BETWEEN 1 AND 10);
  END IF;
END $$;
