-- Sprint 1: accounts, roles, and enough of the profile or organisation to show the home screen.
-- Run this in the Supabase SQL editor. Turn off email confirmation if sign-up should open the home screen immediately.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('volunteer', 'coordinator')),
  full_name text not null,
  email text not null
);

create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  coordinator_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null,
  contact_person text not null
);

alter table public.profiles enable row level security;
alter table public.organisations enable row level security;

create policy "Read own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "Update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Read own organisation"
  on public.organisations
  for select
  to authenticated
  using (auth.uid() = coordinator_id);

create policy "Update own organisation"
  on public.organisations
  for update
  to authenticated
  using (auth.uid() = coordinator_id)
  with check (auth.uid() = coordinator_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'role', 'volunteer'),
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'contact_person', ''),
      ''
    ),
    coalesce(new.email, '')
  );

  if new.raw_user_meta_data->>'role' = 'coordinator' then
    insert into public.organisations (coordinator_id, name, contact_person)
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'organisation_name', ''),
      coalesce(new.raw_user_meta_data->>'contact_person', '')
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
