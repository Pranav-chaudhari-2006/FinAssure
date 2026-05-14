-- Add updated_at if not exists
alter table public.profiles
add column if not exists updated_at timestamptz default now();

-- Ensure it updates automatically
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_auth_user_updated on public.profiles;
create trigger on_auth_user_updated
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();
