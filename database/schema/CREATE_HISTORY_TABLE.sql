-- Create a history table to track net worth over time
CREATE TABLE IF NOT EXISTS public.portfolio_history (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users NOT NULL,
  date date DEFAULT CURRENT_DATE,
  total_value numeric NOT NULL,
  invested_value numeric NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Index for fast retrieval
CREATE INDEX IF NOT EXISTS idx_portfolio_history_user_date ON public.portfolio_history(user_id, date);

-- Policy
ALTER TABLE public.portfolio_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own history" ON public.portfolio_history 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own history" ON public.portfolio_history 
  FOR INSERT WITH CHECK (auth.uid() = user_id);
