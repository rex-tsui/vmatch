-- Let coordinators view volunteer profile details for timetable planning.
-- Run after sprint-2.sql.

create or replace function public.list_volunteer_profiles()
returns table (
    profile_id uuid,
    full_name text,
    profile_role text,
    districts text,
    skills text,
    languages text,
    causes text,
    days text,
    time_of_day text,
    about text,
    experience text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.profile as coordinator
    where coordinator.profile_id = auth.uid()
      and coordinator.profile_role = 'coordinator'
  ) then
    raise exception 'Coordinator access required'
      using errcode = '42501';
  end if;

  return query
  select
    volunteer.profile_id,
    volunteer.full_name,
    volunteer.profile_role,
    volunteer.districts,
    volunteer.skills,
    volunteer.languages,
    volunteer.causes,
    volunteer.days,
    volunteer.time_of_day,
    volunteer.about,
    volunteer.experience
  from public.profile as volunteer
  where volunteer.profile_role = 'volunteer'
  order by volunteer.full_name;
end;
$$;

revoke all on function public.list_volunteer_profiles() from public, anon;
grant execute on function public.list_volunteer_profiles() to authenticated;
