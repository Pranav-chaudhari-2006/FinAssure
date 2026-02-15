-- FIX 1: Add RLS Policies for 'investments'
-- We drop them first to avoid "policy already exists" errors if you run this script effectively.
drop policy if exists "Users can view own investments" on investments;
create policy "Users can view own investments" on investments for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own investments" on investments;
create policy "Users can insert own investments" on investments for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own investments" on investments;
create policy "Users can update own investments" on investments for update using (auth.uid() = user_id);

drop policy if exists "Users can delete own investments" on investments;
create policy "Users can delete own investments" on investments for delete using (auth.uid() = user_id);

-- FIX 2: Add RLS Policies for 'loans'
drop policy if exists "Users can view own loans" on loans;
create policy "Users can view own loans" on loans for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own loans" on loans;
create policy "Users can insert own loans" on loans for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own loans" on loans;
create policy "Users can update own loans" on loans for update using (auth.uid() = user_id);

drop policy if exists "Users can delete own loans" on loans;
create policy "Users can delete own loans" on loans for delete using (auth.uid() = user_id);

-- FIX 3: Add Indexes to fix "Performance" warnings
-- We use 'if not exists' to avoid errors if they are already there.
create index if not exists idx_profiles_user_id on profiles(id);
create index if not exists idx_expenses_user_id on expenses(user_id);
create index if not exists idx_incomes_user_id on incomes(user_id);
create index if not exists idx_portfolio_user_id on portfolio_assets(user_id);
create index if not exists idx_investments_user_id on investments(user_id);
create index if not exists idx_loans_user_id on loans(user_id);
create index if not exists idx_reminders_user_id on reminders(user_id);

-- FIX 4: Optimization Indexes
create index if not exists idx_expenses_date on expenses(date);
create index if not exists idx_incomes_date on incomes(date);
create index if not exists idx_reminders_date on reminders(due_date);
