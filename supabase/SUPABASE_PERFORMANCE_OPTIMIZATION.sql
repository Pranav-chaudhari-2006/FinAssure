-- PERFORMANCE OPTIMIZATION SCRIPT
-- RUN THIS IN YOUR SUPABASE SQL EDITOR

-- 1. FIX: "Function `public.handle_updated_at` has a role mutable search_path"
-- This mitigates security risks and resolves the warning.
ALTER FUNCTION public.handle_updated_at() SET search_path = public;

-- 2. FIX: Performance issues with Row Level Security (RLS)
-- RLS checks 'auth.uid() = user_id' on every query. 
-- Without an index on 'user_id', this causes full table scans which are very slow.

-- Expenses
CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON public.expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(date DESC); -- Speeds up sorting by date

-- Portfolio Assets
CREATE INDEX IF NOT EXISTS idx_portfolio_assets_user_id ON public.portfolio_assets(user_id);

-- Investments
CREATE INDEX IF NOT EXISTS idx_investments_user_id ON public.investments(user_id);

-- Loans
CREATE INDEX IF NOT EXISTS idx_loans_user_id ON public.loans(user_id);

-- Reminders
CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON public.reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_due_date ON public.reminders(due_date); -- Speeds up checking upcoming reminders

-- Incomes (if the table exists from previous features)
CREATE INDEX IF NOT EXISTS idx_incomes_user_id ON public.incomes(user_id);
CREATE INDEX IF NOT EXISTS idx_incomes_date ON public.incomes(date DESC);

-- Profiles (Primary lookup)
CREATE INDEX IF NOT EXISTS idx_profiles_id ON public.profiles(id);

-- 3. ANALYZE to update statistics immediately
ANALYZE public.expenses;
ANALYZE public.portfolio_assets;
ANALYZE public.investments;
ANALYZE public.loans;
ANALYZE public.reminders;
ANALYZE public.profiles;
