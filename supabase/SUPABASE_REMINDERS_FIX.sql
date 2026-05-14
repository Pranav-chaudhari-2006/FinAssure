-- FIX: Add priority to reminders table and ensure structure
-- Run this in Supabase SQL Editor

-- 1. Check if reminders table exists, if so alter it, or recreat it. 
-- Since we are in development, it's cleaner to recreate it to ensure all fields are correct.
DROP TABLE IF EXISTS public.reminders;

-- 2. Create the correct table structure
create table public.reminders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  amount numeric,
  due_date date not null,
  priority text default 'Medium', -- 'High', 'Medium', 'Low'
  type text,                      -- 'Bill', 'EMI', 'Investment', 'Other'
  is_completed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Enable RLS
alter table public.reminders enable row level security;

-- 4. Re-create RLS Policies
create policy "Users can view own reminders" 
  on public.reminders for select 
  using (auth.uid() = user_id);

create policy "Users can insert own reminders" 
  on public.reminders for insert 
  with check (auth.uid() = user_id);

create policy "Users can update own reminders" 
  on public.reminders for update 
  using (auth.uid() = user_id);

create policy "Users can delete own reminders" 
  on public.reminders for delete 
  using (auth.uid() = user_id);
