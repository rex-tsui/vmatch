-- Apply this migration if shift-assignment.sql was already applied.

drop policy if exists shift_assignment_update_own on public.shift_assignment;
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

drop policy if exists shift_assignment_delete_own on public.shift_assignment;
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

grant update, delete on table public.shift_assignment to authenticated;
