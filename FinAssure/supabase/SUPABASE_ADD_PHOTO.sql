-- RUN THIS IN SUPABASE SQL EDITOR
-- This adds the avatar_url column to your profiles table so you can save profile photos from Settings.

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS avatar_url text;

-- Optional: If you want to confirm it worked
SELECT * FROM public.profiles LIMIT 1;
