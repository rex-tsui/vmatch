-- Activity records for coordinator workspaces.
-- Run after sprint-1.sql so the profile, organisation, and last_update trigger
-- function are available.

create table public.activity (
    activity_id uuid primary key default gen_random_uuid(),
    organisation_id bigint not null references public.organisation (
        organisation_id
    ) on delete cascade,
    created_by uuid not null default auth.uid() references public.profile (
        profile_id
    ) on delete restrict,
    title text not null,
    cause text,
    description text not null default '',
    place text not null,
    district text not null default '',
    start_date date not null,
    end_date date not null,
    start_time time,
    end_time time,
    capacity integer not null check (capacity > 0),
    published boolean not null default false,
    created_at timestamptz not null default now(),
    last_update timestamptz not null default now(),
    constraint activity_date_order check (end_date >= start_date),
    constraint activity_time_pair check (
        (start_time is null and end_time is null)
        or (start_time is not null and end_time is not null)
    ),
    constraint activity_same_day_time_order check (
        end_date > start_date
        or start_time is null
        or end_time > start_time
    )
);

create index activity_organisation_dates_idx
    on public.activity (organisation_id, start_date, end_date);

create index activity_published_dates_idx
    on public.activity (start_date, end_date)
    where published;

create trigger activity_set_last_update
before update on public.activity
for each row execute function public.set_last_update();

alter table public.activity enable row level security;

create policy activity_select_published_or_own
on public.activity
for select
to authenticated
using (
    published
    or exists (
        select 1
        from public.organisation
        join public.profile using (profile_id)
        where organisation.organisation_id = activity.organisation_id
          and organisation.profile_id = (select auth.uid())
          and profile.profile_role = 'coordinator'
    )
);

create policy activity_insert_own
on public.activity
for insert
to authenticated
with check (
    created_by = (select auth.uid())
    and
    exists (
        select 1
        from public.organisation
        join public.profile using (profile_id)
        where organisation.organisation_id = activity.organisation_id
          and organisation.profile_id = (select auth.uid())
          and profile.profile_role = 'coordinator'
    )
);

create policy activity_update_own
on public.activity
for update
to authenticated
using (
    exists (
        select 1
        from public.organisation
        join public.profile using (profile_id)
        where organisation.organisation_id = activity.organisation_id
          and organisation.profile_id = (select auth.uid())
          and profile.profile_role = 'coordinator'
    )
)
with check (
    created_by = (select auth.uid())
    and
    exists (
        select 1
        from public.organisation
        join public.profile using (profile_id)
        where organisation.organisation_id = activity.organisation_id
          and organisation.profile_id = (select auth.uid())
          and profile.profile_role = 'coordinator'
    )
);

create policy activity_delete_own
on public.activity
for delete
to authenticated
using (
    exists (
        select 1
        from public.organisation
        join public.profile using (profile_id)
        where organisation.organisation_id = activity.organisation_id
          and organisation.profile_id = (select auth.uid())
          and profile.profile_role = 'coordinator'
    )
);

revoke all on table public.activity from public, anon, authenticated;
grant select, insert, update, delete on table public.activity to authenticated;
