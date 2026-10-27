-- Coordinator shift assignments.
-- Activity and volunteer IDs are text until Sprint 3 persists those records in
-- their own tables; current demo IDs are strings.

create table public.shift_assignment (
    shift_id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profile (profile_id) on delete cascade,
    activity_id text not null,
    volunteer_id text not null,
    shift_date date not null,
    start_time time not null,
    end_time time not null,
    repeat_until date,
    remarks text not null default '',
    created_at timestamptz not null default now(),
    last_update timestamptz not null default now(),
    constraint shift_assignment_time_order check (end_time > start_time),
    constraint shift_assignment_repeat_date check (
        repeat_until is null or repeat_until >= shift_date
    ),
    constraint shift_assignment_unique_start
        unique (user_id, activity_id, volunteer_id, shift_date, start_time)
);

create index shift_assignment_user_date_idx
    on public.shift_assignment (user_id, shift_date);

create trigger shift_assignment_set_last_update
before update on public.shift_assignment
for each row execute function public.set_last_update();

alter table public.shift_assignment enable row level security;

create policy shift_assignment_select_own
on public.shift_assignment
for select
to authenticated
using (
    user_id = (select auth.uid())
    and exists (
        select 1
        from public.profile
        where profile_id = (select auth.uid())
          and profile_role = 'coordinator'
    )
);

create policy shift_assignment_insert_own
on public.shift_assignment
for insert
to authenticated
with check (
    user_id = (select auth.uid())
    and exists (
        select 1
        from public.profile
        where profile_id = (select auth.uid())
          and profile_role = 'coordinator'
    )
);

create policy shift_assignment_update_own
on public.shift_assignment
for update
to authenticated
using (
    user_id = (select auth.uid())
    and exists (
        select 1
        from public.profile
        where profile_id = (select auth.uid())
          and profile_role = 'coordinator'
    )
)
with check (
    user_id = (select auth.uid())
    and exists (
        select 1
        from public.profile
        where profile_id = (select auth.uid())
          and profile_role = 'coordinator'
    )
);

create policy shift_assignment_delete_own
on public.shift_assignment
for delete
to authenticated
using (
    user_id = (select auth.uid())
    and exists (
        select 1
        from public.profile
        where profile_id = (select auth.uid())
          and profile_role = 'coordinator'
    )
);

revoke all on table public.shift_assignment from public, anon, authenticated;
grant select, insert, update, delete on table public.shift_assignment to authenticated;
