-- Sprint 1: account, role, and enough of the profile or organisation to show the home screen.
-- Naming follows the diagram: singular tables, {table}_id keys, foreign keys named
-- for the parent key, and last_update on every table.
-- profile_id stays uuid because it is the Supabase Auth user id.
-- organisation_id is bigint identity: an integer key, wide enough that it does not overflow.
-- last_update is timestamptz so it sorts and compares as a time.

create table public.profile (
    profile_id uuid primary key references auth.users (id) on delete cascade,
    profile_role text not null check (profile_role in ('volunteer', 'coordinator')),
    full_name text not null,
    email text not null unique,
    last_update timestamptz not null default now()
);

create table public.organisation (
    organisation_id bigint generated always as identity primary key,
    profile_id uuid not null unique references public.profile (
        profile_id
    ) on delete cascade,
    organisation_name text not null,
    contact_person text not null,
    last_update timestamptz not null default now()
);

create or replace function public.set_last_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.last_update = now();
  return new;
end;
$$;

create trigger profile_set_last_update
before update on public.profile
for each row execute function public.set_last_update();

create trigger organisation_set_last_update
before update on public.organisation
for each row execute function public.set_last_update();

create or replace function public.organisation_profile_is_coordinator()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.profile
    where profile_id = new.profile_id
      and profile_role = 'coordinator'
  ) then
    raise exception 'An organisation belongs to a coordinator profile';
  end if;
  return new;
end;
$$;

create trigger organisation_profile_is_coordinator
before insert or update of profile_id on public.organisation
for each row execute function public.organisation_profile_is_coordinator();

alter table public.profile enable row level security;
alter table public.organisation enable row level security;

create policy profile_select_own
on public.profile
for select
to authenticated
using ((select auth.uid()) = profile_id);

create policy profile_update_own
on public.profile
for update
to authenticated
using ((select auth.uid()) = profile_id)
with check ((select auth.uid()) = profile_id);

create policy organisation_select_own
on public.organisation
for select
to authenticated
using ((select auth.uid()) = profile_id);

create policy organisation_update_own
on public.organisation
for update
to authenticated
using ((select auth.uid()) = profile_id)
with check ((select auth.uid()) = profile_id);

revoke all on table public.profile from public, anon, authenticated;
revoke all on table public.organisation from public, anon, authenticated;

grant select on table public.profile to authenticated;
grant update (full_name) on table public.profile to authenticated;

grant select on table public.organisation to authenticated;
grant update (
    organisation_name, contact_person
) on table public.organisation to authenticated;

revoke all on sequence public.organisation_organisation_id_seq from public,
anon,
authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profile (profile_id, profile_role, full_name, email)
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
    insert into public.organisation (profile_id, organisation_name, contact_person)
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'organisation_name', ''),
      coalesce(new.raw_user_meta_data->>'contact_person', '')
    );
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public,
anon,
authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- The Auth display name is read from user metadata. Keep it equal to profile.full_name.
create or replace function public.sync_auth_display_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.full_name is not distinct from old.full_name then
    return new;
  end if;

  update auth.users
  set raw_user_meta_data =
    coalesce(raw_user_meta_data, '{}'::jsonb)
    || jsonb_build_object(
      'full_name', new.full_name,
      'display_name', new.full_name
    )
  where id = new.profile_id;

  return new;
end;
$$;

revoke all on function public.sync_auth_display_name() from public,
anon,
authenticated;

create trigger profile_sync_auth_display_name
after insert or update of full_name on public.profile
for each row execute function public.sync_auth_display_name();

update auth.users as auth_user
set
    raw_user_meta_data
    = coalesce(auth_user.raw_user_meta_data, '{}'::jsonb)
    || jsonb_build_object(
        'full_name', profile.full_name,
        'display_name', profile.full_name
    )
from public.profile as profile
where profile.profile_id = auth_user.id;
