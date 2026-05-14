-- FIX: Re-create portfolio_assets table to match Frontend fields
-- Run this in Supabase SQL Editor

-- 1. Backdrop existing table (WARNING: Deletes existing portfolio data)
-- If you want to keep data, you would need ALTER TABLE statements, but this is cleaner for getting the schema right.
DROP TABLE IF EXISTS public.portfolio_assets;

-- 2. Create the correct table structure
create table public.portfolio_assets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null, -- Changed to auth.users for direct linkage, or public.profiles
  asset_type text not null,       -- 'Stocks', 'Mutual Fund', 'Crypto', etc.
  asset_name text not null,       -- Name of the asset
  ticker text,                    -- Ticker symbol (optional for some assets)
  quantity numeric default 1,     -- Number of units
  buy_price numeric default 0,    -- Price at purchase
  current_price numeric default 0,-- Last known price
  buy_date date default current_date,
  interest_rate numeric,          -- For Fixed Deposits
  maturity_date date,             -- For Fixed Deposits
  description text,               -- Extra notes
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Enable RLS
alter table public.portfolio_assets enable row level security;

-- 4. Re-create RLS Policies
create policy "Users can view own assets" 
  on public.portfolio_assets for select 
  using (auth.uid() = user_id);

create policy "Users can insert own assets" 
  on public.portfolio_assets for insert 
  with check (auth.uid() = user_id);

create policy "Users can update own assets" 
  on public.portfolio_assets for update 
  using (auth.uid() = user_id);

create policy "Users can delete own assets" 
  on public.portfolio_assets for delete 
  using (auth.uid() = user_id);
