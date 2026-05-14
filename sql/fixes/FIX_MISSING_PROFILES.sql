-- RUN THIS IN YOUR SUPABASE SQL EDITOR

-- 1. Backfill missing profiles for existing users
-- This takes every user from the Auth system who doesn't have a Profile yet
-- and creates a proper entry for them.
insert into public.profiles (id, email, name, phone)
select 
  id, 
  email,  
  raw_user_meta_data->>'name', 
  raw_user_meta_data->>'phone'
from auth.users
where id not in (select id from public.profiles);

-- 2. Ensure the trigger is robust (in case it wasn't set up perfectly before)
drop trigger if exists on_auth_user_created on auth.users;

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, name, phone)
  values (new.id, new.email, new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing; -- Prevent duplicate errors
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
