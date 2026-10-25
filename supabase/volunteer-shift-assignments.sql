-- Let a volunteer read only shift assignments assigned to their own profile.
-- Run after shift-assignment.sql.

create or replace function public.list_my_shift_assignments()
returns table (
    shift_id uuid,
    user_id uuid,
    activity_id text,
    volunteer_id text,
    shift_date date,
    start_time time,
    end_time time,
    repeat_until date,
    remarks text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.profile as volunteer
    where volunteer.profile_id = auth.uid()
      and volunteer.profile_role = 'volunteer'
  ) then
    raise exception 'Volunteer access required'
      using errcode = '42501';
  end if;

  return query
  select
    assignment.shift_id,
    assignment.user_id,
    assignment.activity_id,
    assignment.volunteer_id,
    assignment.shift_date,
    assignment.start_time,
    assignment.end_time,
    assignment.repeat_until,
    assignment.remarks
  from public.shift_assignment as assignment
  where assignment.volunteer_id = auth.uid()::text
  order by assignment.shift_date, assignment.start_time;
end;
$$;

revoke all on function public.list_my_shift_assignments() from public, anon;
grant execute on function public.list_my_shift_assignments() to authenticated;
