-- FIX 1: Enable Row Level Security on 'incomes' table
-- The error "RLS Disabled in Public" for public.incomes means the table exists but is insecure.

ALTER TABLE public.incomes ENABLE ROW LEVEL SECURITY;

-- Add usage policies for 'incomes' so users can only see/edit their own data.
-- We assume the table has a 'user_id' column, consistent with the rest of the app.

CREATE POLICY "Users can view their own incomes"
ON public.incomes FOR SELECT
TO authenticated
USING ( (select auth.uid()) = user_id );

CREATE POLICY "Users can insert their own incomes"
ON public.incomes FOR INSERT
TO authenticated
WITH CHECK ( (select auth.uid()) = user_id );

CREATE POLICY "Users can update their own incomes"
ON public.incomes FOR UPDATE
TO authenticated
USING ( (select auth.uid()) = user_id );

CREATE POLICY "Users can delete their own incomes"
ON public.incomes FOR DELETE
TO authenticated
USING ( (select auth.uid()) = user_id );


-- FIX 2: Secure the 'handle_new_user' function
-- The error "function public.handle_new_user has a role mutable search_path" is a security risk.
-- We fix it by explicitly setting the search_path to 'public'.

ALTER FUNCTION public.handle_new_user() SET search_path = public;


-- OPTIONAL: Verify RLS on other tables (based on your screenshot these might be fine, but good to ensure)
-- If these policies already exist, these commands might error or be ignored, which is fine.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
