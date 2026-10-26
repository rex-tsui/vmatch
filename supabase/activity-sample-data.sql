-- Run in the Supabase SQL Editor after replacing coordinator@example.com
-- with the email address of the coordinator who should own these records.
do $$
declare
    coordinator_email text := 'coordinator@example.com';
    coordinator_id uuid;
    coordinator_organisation_id bigint;
begin
    select profile.profile_id, organisation.organisation_id
    into coordinator_id, coordinator_organisation_id
    from public.profile
    join public.organisation using (profile_id)
    where lower(profile.email) = lower(coordinator_email)
      and profile.profile_role = 'coordinator';

    if not found then
        raise exception 'No coordinator and organisation found for email %', coordinator_email;
    end if;

    insert into public.activity (
        organisation_id,
        created_by,
        title,
        cause,
        description,
        place,
        district,
        start_date,
        end_date,
        start_time,
        end_time,
        capacity,
        published
    )
    select
        coordinator_organisation_id,
        coordinator_id,
        sample.title,
        sample.cause,
        sample.description,
        sample.place,
        sample.district,
        sample.start_date,
        sample.end_date,
        sample.start_time,
        sample.end_time,
        sample.capacity,
        true
    from (
        values
            (
                'Community garden morning',
                'Environment',
                'Help care for the community garden.',
                'Clissold Community Garden',
                'Clissold',
                date '2026-10-18',
                date '2026-10-18',
                time '09:00',
                time '17:00',
                12
            ),
            (
                'Park clean-up afternoon',
                'Environment',
                'Join a neighbourhood park clean-up.',
                'Clissold Park',
                'Clissold',
                date '2026-10-22',
                date '2026-10-22',
                time '13:00',
                time '16:00',
                20
            ),
            (
                'Seedling workshop',
                'Environment',
                'Take part in a seedling workshop.',
                'Neighbourhood Collective',
                '',
                date '2026-10-30',
                date '2026-10-30',
                time '10:00',
                time '12:00',
                8
            )
    ) as sample (
        title,
        cause,
        description,
        place,
        district,
        start_date,
        end_date,
        start_time,
        end_time,
        capacity
    )
    where not exists (
        select 1
        from public.activity existing
        where existing.organisation_id = coordinator_organisation_id
          and existing.title = sample.title
          and existing.start_date = sample.start_date
    );
end;
$$;

-- Display these records and their coordinator/organisation after insertion.
select
    activity.activity_id,
    activity.title,
    activity.cause,
    activity.description,
    activity.place,
    activity.district,
    activity.start_date,
    activity.end_date,
    activity.start_time,
    activity.end_time,
    activity.capacity,
    activity.published,
    profile.email as coordinator_email,
    organisation.organisation_name
from public.activity
join public.organisation using (organisation_id)
join public.profile using (profile_id)
where lower(profile.email) = lower('coordinator@example.com')
  and activity.title in (
      'Community garden morning',
      'Park clean-up afternoon',
      'Seedling workshop'
  )
order by activity.start_date, activity.start_time;