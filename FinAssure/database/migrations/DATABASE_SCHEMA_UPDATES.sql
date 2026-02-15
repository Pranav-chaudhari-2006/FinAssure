-- =====================================================
-- FinAssure Database Schema Updates
-- Execute these in your Supabase SQL Editor
-- =====================================================

-- 1. ADD MONTH/YEAR TRACKING TO INCOMES
-- =====================================================
ALTER TABLE public.incomes 
ADD COLUMN IF NOT EXISTS month INTEGER,
ADD COLUMN IF NOT EXISTS year INTEGER;

-- Backfill existing income data
UPDATE public.incomes 
SET month = EXTRACT(MONTH FROM created_at)::INTEGER,
    year = EXTRACT(YEAR FROM created_at)::INTEGER
WHERE month IS NULL OR year IS NULL;

COMMENT ON COLUMN public.incomes.month IS 'Month of income (1-12)';
COMMENT ON COLUMN public.incomes.year IS 'Year of income (YYYY)';


-- 2. ADD MONTH/YEAR TRACKING TO EXPENSES
-- =====================================================
ALTER TABLE public.expenses 
ADD COLUMN IF NOT EXISTS month INTEGER,
ADD COLUMN IF NOT EXISTS year INTEGER;

-- Backfill existing expense data using the 'date' column
UPDATE public.expenses 
SET month = EXTRACT(MONTH FROM date)::INTEGER,
    year = EXTRACT(YEAR FROM date)::INTEGER
WHERE month IS NULL OR year IS NULL;

COMMENT ON COLUMN public.expenses.month IS 'Month of expense (1-12)';
COMMENT ON COLUMN public.expenses.year IS 'Year of expense (YYYY)';


-- 3. VERIFY PORTFOLIO_ASSETS TABLE (Should already exist)
-- =====================================================
-- No changes needed - existing columns are sufficient:
-- - asset_type
-- - asset_name
-- - ticker
-- - quantity
-- - buy_price
-- - current_price
-- - buy_date
-- - description


-- 4. CREATE INDEX FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_incomes_month_year 
ON public.incomes(month, year);

CREATE INDEX IF NOT EXISTS idx_expenses_month_year 
ON public.expenses(month, year);


-- 5. VERIFY SCHEMA
-- =====================================================
-- Run this to check if columns were added successfully:
SELECT 
    column_name, 
    data_type 
FROM information_schema.columns 
WHERE table_name IN ('incomes', 'expenses')
  AND column_name IN ('month', 'year')
ORDER BY table_name, column_name;
