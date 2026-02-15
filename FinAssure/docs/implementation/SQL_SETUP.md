# Database Setup for Recurring Expenses

To enable the recurring transaction feature, you need to create a table in your Supabase database.

Run the following SQL in your Supabase SQL Editor:

```sql
create table public.recurring_expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) not null,
  amount numeric not null,
  category text not null,
  description text not null,
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly')),
  start_date date not null,
  last_generated_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Turn on Row Level Security
alter table public.recurring_expenses enable row level security;

-- Policy to allow users to see only their own recurring expenses
create policy "Users can view own recurring expenses"
  on public.recurring_expenses for select
  using ( auth.uid() = user_id );

-- Policy to allow users to insert their own recurring expenses
create policy "Users can insert own recurring expenses"
  on public.recurring_expenses for insert
  with check ( auth.uid() = user_id );

-- Policy to allow users to update their own recurring expenses
create policy "Users can update own recurring expenses"
  on public.recurring_expenses for update
  using ( auth.uid() = user_id );

-- Policy to allow users to delete their own recurring expenses
create policy "Users can delete own recurring expenses"
  on public.recurring_expenses for delete
  using ( auth.uid() = user_id );
```
