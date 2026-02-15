-- Run this query in your Supabase SQL Editor to add the designation column
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS designation text DEFAULT 'Member';

-- Update existing profiles (optional)
UPDATE public.profiles 
SET designation = 'Member' 
WHERE designation IS NULL;
