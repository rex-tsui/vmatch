-- Vmatch database setup for a new Supabase project only.
-- Creates the finished schema, row level security, and a Hong Kong sample community.
-- Sample password for every account: goodtogether
-- Do not run on a project that already has these tables.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Core tables

CREATE TABLE public.profile (
    profile_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    profile_role text NOT NULL CHECK (profile_role IN ('volunteer', 'coordinator')),
    full_name text NOT NULL,
    email text NOT NULL,
    about text NOT NULL DEFAULT '',
    experience text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    last_update timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX profile_email_lower_unique ON public.profile (lower(email));

CREATE TABLE public.organisation (
    organisation_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    profile_id uuid NOT NULL UNIQUE REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    organisation_name text NOT NULL,
    contact_person text NOT NULL,
    year_founded integer CHECK (year_founded IS NULL OR year_founded BETWEEN 1800 AND 2100),
    causes text NOT NULL DEFAULT '',
    community text NOT NULL DEFAULT '',
    district text NOT NULL DEFAULT '',
    address text NOT NULL DEFAULT '',
    phone text NOT NULL DEFAULT '',
    contact_email text NOT NULL DEFAULT '',
    about text NOT NULL DEFAULT '',
    last_update timestamptz NOT NULL DEFAULT now()
);

-- Shared lookup vocabularies for profile and activity.

CREATE TABLE public.cause (
    cause_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX cause_name_lower_unique ON public.cause (lower(name));

CREATE TABLE public.district (
    district_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX district_name_lower_unique ON public.district (lower(name));

CREATE TABLE public.skill (
    skill_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX skill_name_lower_unique ON public.skill (lower(name));

CREATE TABLE public.language (
    language_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX language_name_lower_unique ON public.language (lower(name));

CREATE TABLE public.weekday (
    weekday_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    sort_order integer NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX weekday_name_lower_unique ON public.weekday (lower(name));

CREATE TABLE public.time_of_day (
    time_of_day_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    sort_order integer NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX time_of_day_name_lower_unique ON public.time_of_day (lower(name));

INSERT INTO public.cause (name) VALUES
('Older adults'),
('Children and families'),
('Youth'),
('Food security'),
('Education'),
('Mental wellbeing'),
('Disability inclusion'),
('Ethnic minority inclusion'),
('Environment'),
('Health'),
('Poverty relief'),
('Carer support');

INSERT INTO public.district (name) VALUES
('Central and Western'),
('Wan Chai'),
('Eastern'),
('Southern'),
('Yau Tsim Mong'),
('Sham Shui Po'),
('Kowloon City'),
('Wong Tai Sin'),
('Kwun Tong'),
('Kwai Tsing'),
('Tsuen Wan'),
('Tuen Mun'),
('Yuen Long'),
('North'),
('Tai Po'),
('Sha Tin'),
('Sai Kung'),
('Islands');

INSERT INTO public.skill (name) VALUES
('Food preparation'),
('First aid'),
('Academic tutoring'),
('Befriending'),
('Home visits'),
('Event support'),
('Group facilitation'),
('Administrative support'),
('Arts and crafts'),
('Sports and games'),
('IT support'),
('Escort and accompaniment'),
('Gardening'),
('Translation'),
('Photography');

INSERT INTO public.language (name) VALUES
('Cantonese'),
('English'),
('Putonghua'),
('Urdu'),
('Hindi'),
('Nepali'),
('Tagalog'),
('Bahasa Indonesia');

INSERT INTO public.weekday (name, sort_order) VALUES
('Monday', 1),
('Tuesday', 2),
('Wednesday', 3),
('Thursday', 4),
('Friday', 5),
('Saturday', 6),
('Sunday', 7);

INSERT INTO public.time_of_day (name, sort_order) VALUES
('Morning', 1),
('Afternoon', 2),
('Evening', 3);

CREATE TABLE public.profile_cause (
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    cause_id bigint NOT NULL REFERENCES public.cause (cause_id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, cause_id)
);

CREATE TABLE public.profile_district (
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    district_id bigint NOT NULL REFERENCES public.district (district_id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, district_id)
);

CREATE TABLE public.profile_skill (
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    skill_id bigint NOT NULL REFERENCES public.skill (skill_id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, skill_id)
);

CREATE TABLE public.profile_language (
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    language_id bigint NOT NULL REFERENCES public.language (language_id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, language_id)
);

CREATE TABLE public.profile_weekday (
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    weekday_id bigint NOT NULL REFERENCES public.weekday (weekday_id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, weekday_id)
);

CREATE TABLE public.profile_time_of_day (
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    time_of_day_id bigint NOT NULL REFERENCES public.time_of_day (time_of_day_id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, time_of_day_id)
);



CREATE TABLE public.activity (
    activity_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id bigint NOT NULL REFERENCES public.organisation (organisation_id) ON DELETE CASCADE,
    created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profile (profile_id) ON DELETE RESTRICT,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    place text NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    start_time time,
    end_time time,
    capacity integer NOT NULL,
    published boolean NOT NULL DEFAULT false,
    cause_id bigint REFERENCES public.cause (cause_id) ON DELETE RESTRICT,
    district_id bigint REFERENCES public.district (district_id) ON DELETE RESTRICT,
    cover_key text,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_update timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.application (
    application_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    activity_id uuid NOT NULL REFERENCES public.activity (activity_id) ON DELETE CASCADE,
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT application_activity_profile_key UNIQUE (activity_id, profile_id)
);

CREATE TABLE public.application_preferred_timeslot (
    timeslot_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id uuid NOT NULL REFERENCES public.application (application_id) ON DELETE CASCADE,
    preferred_start_time timestamptz NOT NULL,
    preferred_end_time timestamptz NOT NULL,
    CONSTRAINT application_preferred_timeslot_time_order
        CHECK (preferred_end_time > preferred_start_time),
    CONSTRAINT application_preferred_timeslot_unique
        UNIQUE (application_id, preferred_start_time, preferred_end_time)
);

CREATE OR REPLACE FUNCTION public.submit_activity_application(
    p_activity_id uuid,
    p_preferred_timeslots jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    owner_id uuid := auth.uid();
    new_application_id uuid;
BEGIN
    IF owner_id IS NULL THEN
        RAISE EXCEPTION 'Sign in to apply.' USING errcode = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profile
        WHERE profile_id = owner_id
          AND profile_role = 'volunteer'
    ) THEN
        RAISE EXCEPTION 'Sign in as a volunteer to apply.' USING errcode = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.activity
        WHERE activity_id = p_activity_id
          AND published
    ) THEN
        RAISE EXCEPTION 'Activity is not open for applications.' USING errcode = '42501';
    END IF;

    IF jsonb_typeof(p_preferred_timeslots) IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Choose at least one timeslot.';
    END IF;

    IF jsonb_array_length(p_preferred_timeslots) = 0 THEN
        RAISE EXCEPTION 'Choose at least one timeslot.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM jsonb_array_elements(p_preferred_timeslots) AS item(value)
        WHERE jsonb_typeof(item.value) IS DISTINCT FROM 'object'
           OR nullif(item.value->>'preferred_start_time', '') IS NULL
           OR nullif(item.value->>'preferred_end_time', '') IS NULL
    ) THEN
        RAISE EXCEPTION 'Each timeslot requires a preferred start and end time.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM jsonb_array_elements(p_preferred_timeslots) AS item(value)
        WHERE (item.value->>'preferred_end_time')::timestamptz
              <= (item.value->>'preferred_start_time')::timestamptz
    ) THEN
        RAISE EXCEPTION 'Preferred end time must be after start time.';
    END IF;

    INSERT INTO public.application (activity_id, profile_id)
    VALUES (p_activity_id, owner_id)
    RETURNING application_id INTO new_application_id;

    INSERT INTO public.application_preferred_timeslot (
        application_id,
        preferred_start_time,
        preferred_end_time
    )
    SELECT new_application_id,
           (item.value->>'preferred_start_time')::timestamptz,
           (item.value->>'preferred_end_time')::timestamptz
    FROM jsonb_array_elements(p_preferred_timeslots) AS item(value);

    RETURN new_application_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_activity_application(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_activity_application(uuid, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_last_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
begin
  new.last_update = now();
  return new;
end;
$$;

CREATE TRIGGER profile_set_last_update
BEFORE UPDATE ON public.profile
FOR EACH ROW EXECUTE FUNCTION public.set_last_update();

CREATE TRIGGER organisation_set_last_update
BEFORE UPDATE ON public.organisation
FOR EACH ROW EXECUTE FUNCTION public.set_last_update();

CREATE TRIGGER activity_set_last_update
BEFORE UPDATE ON public.activity
FOR EACH ROW EXECUTE FUNCTION public.set_last_update();

CREATE OR REPLACE FUNCTION public.organisation_profile_is_coordinator()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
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

CREATE TRIGGER organisation_profile_is_coordinator
BEFORE INSERT OR UPDATE OF profile_id ON public.organisation
FOR EACH ROW EXECUTE FUNCTION public.organisation_profile_is_coordinator();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

REVOKE ALL ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.sync_auth_display_name()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

REVOKE ALL ON FUNCTION public.sync_auth_display_name() FROM public, anon, authenticated;

CREATE TRIGGER profile_sync_auth_display_name
AFTER INSERT OR UPDATE OF full_name ON public.profile
FOR EACH ROW EXECUTE FUNCTION public.sync_auth_display_name();

CREATE OR REPLACE FUNCTION public.list_volunteer_profiles()
RETURNS TABLE (
    profile_id uuid,
    full_name text,
    profile_role text,
    districts text[],
    skills text[],
    languages text[],
    causes text[],
    days text[],
    time_of_day text[],
    about text,
    experience text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    coalesce((
      select array_agg(district.name order by district.name)
      from public.profile_district as link
      join public.district on district.district_id = link.district_id
      where link.profile_id = volunteer.profile_id
    ), '{}'::text[]),
    coalesce((
      select array_agg(skill.name order by skill.name)
      from public.profile_skill as link
      join public.skill on skill.skill_id = link.skill_id
      where link.profile_id = volunteer.profile_id
    ), '{}'::text[]),
    coalesce((
      select array_agg(language.name order by language.name)
      from public.profile_language as link
      join public.language on language.language_id = link.language_id
      where link.profile_id = volunteer.profile_id
    ), '{}'::text[]),
    coalesce((
      select array_agg(cause.name order by cause.name)
      from public.profile_cause as link
      join public.cause on cause.cause_id = link.cause_id
      where link.profile_id = volunteer.profile_id
    ), '{}'::text[]),
    coalesce((
      select array_agg(weekday.name order by weekday.sort_order)
      from public.profile_weekday as link
      join public.weekday on weekday.weekday_id = link.weekday_id
      where link.profile_id = volunteer.profile_id
    ), '{}'::text[]),
    coalesce((
      select array_agg(slot.name order by slot.sort_order)
      from public.profile_time_of_day as link
      join public.time_of_day as slot on slot.time_of_day_id = link.time_of_day_id
      where link.profile_id = volunteer.profile_id
    ), '{}'::text[]),
    volunteer.about,
    volunteer.experience
  from public.profile as volunteer
  where volunteer.profile_role = 'volunteer'
  order by volunteer.full_name;
end;
$$;

CREATE OR REPLACE FUNCTION public.save_volunteer_profile(
    p_full_name text,
    p_about text,
    p_experience text,
    p_cause_ids bigint[],
    p_district_ids bigint[],
    p_skill_ids bigint[],
    p_language_ids bigint[],
    p_weekday_ids bigint[],
    p_time_of_day_ids bigint[]
)
RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.profile
    where profile_id = owner_id
      and profile_role = 'volunteer'
  ) then
    raise exception 'Volunteer access required' using errcode = '42501';
  end if;

  if trim(coalesce(p_full_name, '')) = '' then
    raise exception 'Enter your full name.';
  end if;

  if exists (
    select 1
    from unnest(coalesce(p_cause_ids, '{}'::bigint[])) as item(id)
    left join public.cause on cause.cause_id = item.id and cause.active
    where cause.cause_id is null
  ) then
    raise exception 'Invalid cause selection.';
  end if;

  if exists (
    select 1
    from unnest(coalesce(p_district_ids, '{}'::bigint[])) as item(id)
    left join public.district on district.district_id = item.id and district.active
    where district.district_id is null
  ) then
    raise exception 'Invalid district selection.';
  end if;

  if exists (
    select 1
    from unnest(coalesce(p_skill_ids, '{}'::bigint[])) as item(id)
    left join public.skill on skill.skill_id = item.id and skill.active
    where skill.skill_id is null
  ) then
    raise exception 'Invalid skill selection.';
  end if;

  if exists (
    select 1
    from unnest(coalesce(p_language_ids, '{}'::bigint[])) as item(id)
    left join public.language on language.language_id = item.id and language.active
    where language.language_id is null
  ) then
    raise exception 'Invalid language selection.';
  end if;

  if exists (
    select 1
    from unnest(coalesce(p_weekday_ids, '{}'::bigint[])) as item(id)
    left join public.weekday on weekday.weekday_id = item.id and weekday.active
    where weekday.weekday_id is null
  ) then
    raise exception 'Invalid day selection.';
  end if;

  if exists (
    select 1
    from unnest(coalesce(p_time_of_day_ids, '{}'::bigint[])) as item(id)
    left join public.time_of_day on time_of_day.time_of_day_id = item.id and time_of_day.active
    where time_of_day.time_of_day_id is null
  ) then
    raise exception 'Invalid time of day selection.';
  end if;

  update public.profile
  set
    full_name = trim(p_full_name),
    about = coalesce(p_about, ''),
    experience = coalesce(p_experience, '')
  where profile_id = owner_id;

  delete from public.profile_cause where profile_id = owner_id;
  delete from public.profile_district where profile_id = owner_id;
  delete from public.profile_skill where profile_id = owner_id;
  delete from public.profile_language where profile_id = owner_id;
  delete from public.profile_weekday where profile_id = owner_id;
  delete from public.profile_time_of_day where profile_id = owner_id;

  insert into public.profile_cause (profile_id, cause_id)
  select owner_id, item.id
  from unnest(coalesce(p_cause_ids, '{}'::bigint[])) as item(id);

  insert into public.profile_district (profile_id, district_id)
  select owner_id, item.id
  from unnest(coalesce(p_district_ids, '{}'::bigint[])) as item(id);

  insert into public.profile_skill (profile_id, skill_id)
  select owner_id, item.id
  from unnest(coalesce(p_skill_ids, '{}'::bigint[])) as item(id);

  insert into public.profile_language (profile_id, language_id)
  select owner_id, item.id
  from unnest(coalesce(p_language_ids, '{}'::bigint[])) as item(id);

  insert into public.profile_weekday (profile_id, weekday_id)
  select owner_id, item.id
  from unnest(coalesce(p_weekday_ids, '{}'::bigint[])) as item(id);

  insert into public.profile_time_of_day (profile_id, time_of_day_id)
  select owner_id, item.id
  from unnest(coalesce(p_time_of_day_ids, '{}'::bigint[])) as item(id);
end;
$$;

REVOKE ALL ON FUNCTION public.list_volunteer_profiles() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.list_volunteer_profiles() TO authenticated;

REVOKE ALL ON FUNCTION public.save_volunteer_profile(
    text, text, text, bigint[], bigint[], bigint[], bigint[], bigint[], bigint[]
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_volunteer_profile(
    text, text, text, bigint[], bigint[], bigint[], bigint[], bigint[], bigint[]
) TO authenticated;

CREATE OR REPLACE FUNCTION public.coordinator_can_read_applicant(target_profile uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.application AS app
        JOIN public.activity AS activity_row ON activity_row.activity_id = app.activity_id
        JOIN public.organisation AS org ON org.organisation_id = activity_row.organisation_id
        WHERE app.profile_id = target_profile
          AND org.profile_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.coordinator_can_read_applicant(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coordinator_can_read_applicant(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_activity_applicant_profile(
    p_activity_id uuid,
    p_profile_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    result json;
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.activity AS activity_row
        JOIN public.organisation AS org ON org.organisation_id = activity_row.organisation_id
        JOIN public.profile AS coordinator ON coordinator.profile_id = org.profile_id
        WHERE activity_row.activity_id = p_activity_id
          AND coordinator.profile_id = auth.uid()
          AND coordinator.profile_role = 'coordinator'
    ) THEN
        RAISE EXCEPTION 'Coordinator access required' USING errcode = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.application AS app
        WHERE app.activity_id = p_activity_id
          AND app.profile_id = p_profile_id
    ) THEN
        RAISE EXCEPTION 'Applicant not found' USING errcode = 'P0002';
    END IF;

    SELECT json_build_object(
        'profile_id', volunteer.profile_id,
        'full_name', volunteer.full_name,
        'about', volunteer.about,
        'experience', volunteer.experience,
        'districts', coalesce((
            SELECT array_agg(district.name ORDER BY district.name)
            FROM public.profile_district AS link
            JOIN public.district ON district.district_id = link.district_id
            WHERE link.profile_id = volunteer.profile_id
        ), '{}'::text[]),
        'skills', coalesce((
            SELECT array_agg(skill.name ORDER BY skill.name)
            FROM public.profile_skill AS link
            JOIN public.skill ON skill.skill_id = link.skill_id
            WHERE link.profile_id = volunteer.profile_id
        ), '{}'::text[]),
        'languages', coalesce((
            SELECT array_agg(language.name ORDER BY language.name)
            FROM public.profile_language AS link
            JOIN public.language ON language.language_id = link.language_id
            WHERE link.profile_id = volunteer.profile_id
        ), '{}'::text[]),
        'causes', coalesce((
            SELECT array_agg(cause.name ORDER BY cause.name)
            FROM public.profile_cause AS link
            JOIN public.cause ON cause.cause_id = link.cause_id
            WHERE link.profile_id = volunteer.profile_id
        ), '{}'::text[]),
        'days', coalesce((
            SELECT array_agg(weekday.name ORDER BY weekday.sort_order)
            FROM public.profile_weekday AS link
            JOIN public.weekday ON weekday.weekday_id = link.weekday_id
            WHERE link.profile_id = volunteer.profile_id
        ), '{}'::text[]),
        'time_of_day', coalesce((
            SELECT array_agg(slot.name ORDER BY slot.sort_order)
            FROM public.profile_time_of_day AS link
            JOIN public.time_of_day AS slot ON slot.time_of_day_id = link.time_of_day_id
            WHERE link.profile_id = volunteer.profile_id
        ), '{}'::text[])
    )
    INTO result
    FROM public.profile AS volunteer
    WHERE volunteer.profile_id = p_profile_id
      AND volunteer.profile_role = 'volunteer';

    RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_activity_applicant_profile(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_activity_applicant_profile(uuid, uuid) TO authenticated;

ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_preferred_timeslot ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cause ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.district ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.language ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekday ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_of_day ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_cause ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_district ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_skill ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_language ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_weekday ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_time_of_day ENABLE ROW LEVEL SECURITY;

CREATE POLICY profile_select_own ON public.profile
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = profile_id);

CREATE POLICY profile_update_own ON public.profile
FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = profile_id)
WITH CHECK ((SELECT auth.uid()) = profile_id);

CREATE POLICY profile_select_activity_applicant ON public.profile
FOR SELECT TO authenticated
USING (public.coordinator_can_read_applicant(profile_id));

CREATE POLICY organisation_select_own ON public.organisation
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = profile_id);

CREATE OR REPLACE FUNCTION public.coordinator_owns_organisation(p_organisation_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organisation
    WHERE organisation_id = p_organisation_id
      AND profile_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.coordinator_owns_organisation(bigint) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coordinator_owns_organisation(bigint) TO authenticated;

CREATE OR REPLACE FUNCTION public.organisation_has_published_activity(p_organisation_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.activity
    WHERE organisation_id = p_organisation_id
      AND published
  );
$$;

REVOKE ALL ON FUNCTION public.organisation_has_published_activity(bigint) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.organisation_has_published_activity(bigint) TO authenticated;

CREATE POLICY organisation_select_published_activity ON public.organisation
FOR SELECT TO authenticated
USING (public.organisation_has_published_activity(organisation_id));

CREATE POLICY organisation_update_own ON public.organisation
FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = profile_id)
WITH CHECK ((SELECT auth.uid()) = profile_id);

CREATE POLICY activity_select_published_or_own ON public.activity
FOR SELECT TO authenticated
USING (
  published
  OR public.coordinator_owns_organisation(organisation_id)
);

CREATE POLICY activity_insert_own ON public.activity
FOR INSERT TO authenticated
WITH CHECK (
  created_by = (SELECT auth.uid())
  AND public.coordinator_owns_organisation(organisation_id)
);

CREATE POLICY activity_update_own ON public.activity
FOR UPDATE TO authenticated
USING (public.coordinator_owns_organisation(organisation_id))
WITH CHECK (
  created_by = (SELECT auth.uid())
  AND public.coordinator_owns_organisation(organisation_id)
);

CREATE POLICY activity_delete_own ON public.activity
FOR DELETE TO authenticated
USING (public.coordinator_owns_organisation(organisation_id));

CREATE POLICY application_insert_volunteer ON public.application
FOR INSERT TO authenticated
WITH CHECK (
  profile_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.profile AS volunteer
    WHERE volunteer.profile_id = auth.uid()
      AND volunteer.profile_role = 'volunteer'
  )
  AND EXISTS (
    SELECT 1
    FROM public.activity AS activity_row
    WHERE activity_row.activity_id = application.activity_id
      AND activity_row.published
  )
);

CREATE POLICY application_select_own ON public.application
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

CREATE POLICY application_delete_own ON public.application
FOR DELETE TO authenticated
USING (
  profile_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.profile AS volunteer
    WHERE volunteer.profile_id = auth.uid()
      AND volunteer.profile_role = 'volunteer'
  )
);

CREATE POLICY application_select_coordinator ON public.application
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.activity AS activity_row
    JOIN public.organisation AS org ON org.organisation_id = activity_row.organisation_id
    WHERE activity_row.activity_id = application.activity_id
      AND org.profile_id = auth.uid()
  )
);

CREATE POLICY application_preferred_timeslot_select_own
ON public.application_preferred_timeslot
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.application AS app
    WHERE app.application_id = application_preferred_timeslot.application_id
      AND app.profile_id = auth.uid()
  )
);

CREATE POLICY application_preferred_timeslot_insert_own
ON public.application_preferred_timeslot
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.application AS app
    JOIN public.profile AS volunteer ON volunteer.profile_id = app.profile_id
    WHERE app.application_id = application_preferred_timeslot.application_id
      AND app.profile_id = auth.uid()
      AND volunteer.profile_role = 'volunteer'
  )
);

CREATE POLICY application_preferred_timeslot_select_coordinator
ON public.application_preferred_timeslot
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.application AS app
    JOIN public.activity AS activity_row ON activity_row.activity_id = app.activity_id
    JOIN public.organisation AS org ON org.organisation_id = activity_row.organisation_id
    WHERE app.application_id = application_preferred_timeslot.application_id
      AND org.profile_id = auth.uid()
  )
);

CREATE POLICY cause_select_authenticated ON public.cause FOR SELECT TO authenticated USING (true);
CREATE POLICY district_select_authenticated ON public.district FOR SELECT TO authenticated USING (true);
CREATE POLICY skill_select_authenticated ON public.skill FOR SELECT TO authenticated USING (true);
CREATE POLICY language_select_authenticated ON public.language FOR SELECT TO authenticated USING (true);
CREATE POLICY weekday_select_authenticated ON public.weekday FOR SELECT TO authenticated USING (true);
CREATE POLICY time_of_day_select_authenticated ON public.time_of_day FOR SELECT TO authenticated USING (true);

CREATE POLICY profile_cause_select_own ON public.profile_cause FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_cause_insert_own ON public.profile_cause FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_cause_delete_own ON public.profile_cause FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_district_select_own ON public.profile_district FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_district_insert_own ON public.profile_district FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_district_delete_own ON public.profile_district FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_skill_select_own ON public.profile_skill FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_skill_insert_own ON public.profile_skill FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_skill_delete_own ON public.profile_skill FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_language_select_own ON public.profile_language FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_language_insert_own ON public.profile_language FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_language_delete_own ON public.profile_language FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_weekday_select_own ON public.profile_weekday FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_weekday_insert_own ON public.profile_weekday FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_weekday_delete_own ON public.profile_weekday FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_time_of_day_select_own ON public.profile_time_of_day FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_time_of_day_insert_own ON public.profile_time_of_day FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY profile_time_of_day_delete_own ON public.profile_time_of_day FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.profile FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.organisation FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.activity FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.application FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.cause FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.district FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.skill FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.language FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.weekday FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.time_of_day FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.profile_cause FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.profile_district FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.profile_skill FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.profile_language FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.profile_weekday FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.profile_time_of_day FROM public, anon, authenticated;
REVOKE ALL ON SEQUENCE public.organisation_organisation_id_seq FROM public, anon, authenticated;

GRANT SELECT ON TABLE public.profile TO authenticated;
GRANT UPDATE (full_name, about, experience) ON TABLE public.profile TO authenticated;
GRANT SELECT ON TABLE public.organisation TO authenticated;
GRANT UPDATE (
    organisation_name, contact_person, year_founded, causes, community,
    district, address, phone, contact_email, about
) ON TABLE public.organisation TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.activity TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application TO authenticated;
GRANT SELECT, INSERT ON TABLE public.application_preferred_timeslot TO authenticated;
GRANT SELECT ON TABLE public.cause TO authenticated;
GRANT SELECT ON TABLE public.district TO authenticated;
GRANT SELECT ON TABLE public.skill TO authenticated;
GRANT SELECT ON TABLE public.language TO authenticated;
GRANT SELECT ON TABLE public.weekday TO authenticated;
GRANT SELECT ON TABLE public.time_of_day TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.profile_cause TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.profile_district TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.profile_skill TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.profile_language TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.profile_weekday TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.profile_time_of_day TO authenticated;


-- Sample accounts (password goodtogether)
CREATE OR REPLACE FUNCTION public.vmatch_seed_auth_user(
  p_id uuid,
  p_email text,
  p_meta jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth, public, extensions
AS $$
BEGIN
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    is_sso_user,
    is_anonymous
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    p_id,
    'authenticated',
    'authenticated',
    p_email,
    extensions.crypt('goodtogether', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    p_meta,
    now(),
    now(),
    '',
    '',
    '',
    '',
    false,
    false
  );

  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    p_id,
    p_id::text,
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
    'email',
    now(),
    now(),
    now()
  );
END;
$$;

SELECT public.vmatch_seed_auth_user('a2000000-0000-4000-8000-000000000001'::uuid, 'hello@neighbourhood.hk', '{"role":"coordinator","full_name":"Alex Wong","organisation_name":"Neighbourhood Collective","contact_person":"Alex Wong"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a2000000-0000-4000-8000-000000000002'::uuid, 'jamie@harbourhelpers.hk', '{"role":"coordinator","full_name":"Jamie Lee","organisation_name":"Harbour Helpers","contact_person":"Jamie Lee"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a2000000-0000-4000-8000-000000000003'::uuid, 'sam@kowlooncare.hk', '{"role":"coordinator","full_name":"Sam Taylor","organisation_name":"Kowloon Care Network","contact_person":"Sam Taylor"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000001'::uuid, 'maya.chan@email.com', '{"role":"volunteer","full_name":"Maya Chan"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000002'::uuid, 'daniel.wu@email.com', '{"role":"volunteer","full_name":"Daniel Wu"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000003'::uuid, 'lily.cheung@email.com', '{"role":"volunteer","full_name":"Lily Cheung"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000004'::uuid, 'marcus.ho@email.com', '{"role":"volunteer","full_name":"Marcus Ho"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000005'::uuid, 'nina.wong@email.com', '{"role":"volunteer","full_name":"Nina Wong"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000006'::uuid, 'omar.hassan@email.com', '{"role":"volunteer","full_name":"Omar Hassan"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000007'::uuid, 'fiona.lau@email.com', '{"role":"volunteer","full_name":"Fiona Lau"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000008'::uuid, 'ethan.ng@email.com', '{"role":"volunteer","full_name":"Ethan Ng"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000009'::uuid, 'grace.tam@email.com', '{"role":"volunteer","full_name":"Grace Tam"}'::jsonb);
SELECT public.vmatch_seed_auth_user('a1000000-0000-4000-8000-000000000010'::uuid, 'henry.yu@email.com', '{"role":"volunteer","full_name":"Henry Yu"}'::jsonb);

DROP FUNCTION public.vmatch_seed_auth_user(uuid, text, jsonb);

UPDATE public.profile SET about = 'Weekend volunteer who likes food programmes.', experience = 'Pantry packing and meal prep since 2024.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000001';
UPDATE public.profile SET about = 'IT worker with Saturday mornings free.', experience = 'Event support at school fairs.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000002';
UPDATE public.profile SET about = 'Retired teacher.', experience = 'Tutoring primary students.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000003';
UPDATE public.profile SET about = 'University student.', experience = 'Sports day volunteer.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000004';
UPDATE public.profile SET about = 'Likes befriending visits.', experience = 'Home visits with a seniors NGO.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000005';
UPDATE public.profile SET about = 'Bilingual community supporter.', experience = 'Translation at health talks.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000006';
UPDATE public.profile SET about = 'Gardening on rooftops.', experience = 'Estate herb beds.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000007';
UPDATE public.profile SET about = 'Photography for charity events.', experience = 'Shot two NGO galas.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000008';
UPDATE public.profile SET about = 'Carer looking for flexible shifts.', experience = 'Administrative help at a centre.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000009';
UPDATE public.profile SET about = 'Coastal clean-up regular.', experience = 'Monthly beach teams.' WHERE profile_id = 'a1000000-0000-4000-8000-000000000010';

UPDATE public.organisation AS org
SET
  year_founded = 2018,
  district = 'Sham Shui Po',
  address = 'Unit 4B, Nam Cheong Street, Sham Shui Po',
  phone = '+852 2345 6789',
  contact_email = 'hello@neighbourhood.hk',
  about = 'Grassroots mutual aid for Sham Shui Po neighbours.',
  community = 'Hong Kong'
FROM public.profile AS profile_row
WHERE org.profile_id = profile_row.profile_id
  AND profile_row.email = 'hello@neighbourhood.hk';

UPDATE public.organisation AS org
SET
  year_founded = 2015,
  district = 'Wan Chai',
  address = '12 Harbour Road, Wan Chai',
  phone = '+852 2888 1200',
  contact_email = 'jamie@harbourhelpers.hk',
  about = 'Weekend projects along the harbour and nearby estates.',
  community = 'Hong Kong'
FROM public.profile AS profile_row
WHERE org.profile_id = profile_row.profile_id
  AND profile_row.email = 'jamie@harbourhelpers.hk';

UPDATE public.organisation AS org
SET
  year_founded = 2012,
  district = 'Kowloon City',
  address = '88 Junction Road, Kowloon City',
  phone = '+852 2711 4400',
  contact_email = 'sam@kowlooncare.hk',
  about = 'Intergenerational programmes across Kowloon.',
  community = 'Hong Kong'
FROM public.profile AS profile_row
WHERE org.profile_id = profile_row.profile_id
  AND profile_row.email = 'sam@kowlooncare.hk';

INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000001', 4);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000001', 8);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000001', 6);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000001', 7);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000001', 1);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000001', 6);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000001', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000001', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000001', 6);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000001', 7);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000001', 1);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000001', 2);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000002', 5);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000002', 9);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000002', 1);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000002', 2);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000002', 11);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000002', 6);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000002', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000002', 2);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000002', 3);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000002', 6);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000002', 1);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000003', 2);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000003', 5);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000003', 16);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000003', 17);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000003', 3);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000003', 7);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000003', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000003', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000003', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000003', 4);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000003', 2);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000004', 3);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000004', 10);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000004', 9);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000004', 8);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000004', 10);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000004', 2);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000004', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000004', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000004', 6);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000004', 7);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000004', 1);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000004', 2);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000005', 1);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000005', 12);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000005', 7);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000005', 6);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000005', 4);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000005', 5);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000005', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000005', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000005', 3);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000005', 5);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000005', 2);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000006', 8);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000006', 10);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000006', 5);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000006', 6);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000006', 14);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000006', 6);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000006', 2);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000006', 4);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000006', 6);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000006', 2);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000007', 9);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000007', 4);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000007', 11);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000007', 10);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000007', 13);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000007', 9);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000007', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000007', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000007', 7);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000007', 1);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000008', 6);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000008', 11);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000008', 2);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000008', 3);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000008', 15);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000008', 6);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000008', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000008', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000008', 6);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000008', 2);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000008', 3);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000009', 12);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000009', 1);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000009', 14);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000009', 15);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000009', 8);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000009', 12);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000009', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000009', 3);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000009', 1);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000009', 3);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000009', 1);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000010', 9);
INSERT INTO public.profile_cause (profile_id, cause_id) VALUES ('a1000000-0000-4000-8000-000000000010', 11);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000010', 4);
INSERT INTO public.profile_district (profile_id, district_id) VALUES ('a1000000-0000-4000-8000-000000000010', 18);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000010', 6);
INSERT INTO public.profile_skill (profile_id, skill_id) VALUES ('a1000000-0000-4000-8000-000000000010', 13);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000010', 1);
INSERT INTO public.profile_language (profile_id, language_id) VALUES ('a1000000-0000-4000-8000-000000000010', 2);
INSERT INTO public.profile_weekday (profile_id, weekday_id) VALUES ('a1000000-0000-4000-8000-000000000010', 7);
INSERT INTO public.profile_time_of_day (profile_id, time_of_day_id) VALUES ('a1000000-0000-4000-8000-000000000010', 1);

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000001'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Community pantry packing',
  'Sort donated groceries and pack bags for pickup.',
  'Nam Cheong community room',
  '2027-02-07'::date,
  '2027-02-07'::date,
  '09:00'::time,
  '12:00'::time,
  8,
  true,
  4,
  6,
  'pantry'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'hello@neighbourhood.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000002'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Greener neighbourhood',
  'Tend planter boxes and sweep nearby lanes.',
  'Nam Cheong Street',
  '2027-02-14'::date,
  '2027-02-14'::date,
  '10:00'::time,
  '13:00'::time,
  10,
  true,
  9,
  6,
  'garden'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'hello@neighbourhood.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000003'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Senior visit day',
  'Pair up for tea and a short walk.',
  'Sham Shui Po day centre',
  '2027-02-21'::date,
  '2027-02-21'::date,
  '14:00'::time,
  '17:00'::time,
  6,
  true,
  1,
  6,
  'seniors'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'hello@neighbourhood.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000004'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Food drive planning',
  'Draft shift plan only — not published yet.',
  'Nam Cheong community room',
  '2027-03-05'::date,
  '2027-03-05'::date,
  '19:00'::time,
  '21:00'::time,
  4,
  false,
  4,
  6,
  'pantry'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'hello@neighbourhood.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000005'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Harbour shoreline clean-up',
  'Gloves and bags provided.',
  'Wan Chai pier',
  '2027-02-08'::date,
  '2027-02-08'::date,
  '08:30'::time,
  '11:30'::time,
  20,
  true,
  9,
  2,
  'coast'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'jamie@harbourhelpers.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000006'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Little readers club',
  'Read aloud with primary pupils.',
  'Wan Chai community library',
  '2027-02-15'::date,
  '2027-02-15'::date,
  '15:00'::time,
  '17:00'::time,
  5,
  true,
  5,
  2,
  'readers'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'jamie@harbourhelpers.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000007'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Harbour pantry refill',
  'Restock shelves for evening pickup.',
  'Harbour Helpers store',
  '2027-02-22'::date,
  '2027-02-22'::date,
  '18:00'::time,
  '20:00'::time,
  6,
  true,
  4,
  2,
  'pantry'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'jamie@harbourhelpers.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000008'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Rooftop gardening weekend',
  'Two Saturday mornings on the same beds.',
  'Lockhart Road rooftop',
  '2027-02-27'::date,
  '2027-03-06'::date,
  '09:00'::time,
  '12:00'::time,
  8,
  true,
  9,
  2,
  'garden'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'jamie@harbourhelpers.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-000000000009'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Elderly lunch service',
  'Serve and chat over lunch.',
  'Kowloon City neighbourhood centre',
  '2027-02-06'::date,
  '2027-02-06'::date,
  '11:00'::time,
  '14:00'::time,
  8,
  true,
  1,
  7,
  'seniors'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'sam@kowlooncare.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-00000000000a'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Youth homework club',
  'Three-week after-school support.',
  'Junction Road study room',
  '2027-02-13'::date,
  '2027-03-06'::date,
  '16:00'::time,
  '18:00'::time,
  6,
  true,
  5,
  7,
  'readers'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'sam@kowlooncare.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-00000000000b'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Food sorting shift',
  'Label and sort dry goods.',
  'Kowloon Care warehouse',
  '2027-02-20'::date,
  '2027-02-20'::date,
  '10:00'::time,
  '13:00'::time,
  10,
  true,
  4,
  7,
  'pantry'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'sam@kowlooncare.hk';

INSERT INTO public.activity (
  activity_id,
  organisation_id,
  created_by,
  title,
  description,
  place,
  start_date,
  end_date,
  start_time,
  end_time,
  capacity,
  published,
  cause_id,
  district_id,
  cover_key
)
SELECT
  'c1000000-0000-4000-8000-00000000000c'::uuid,
  org.organisation_id,
  profile_row.profile_id,
  'Community sports day',
  'Station games for families.',
  'Kowloon City playground',
  '2027-03-14'::date,
  '2027-03-14'::date,
  '09:00'::time,
  '15:00'::time,
  15,
  true,
  3,
  7,
  'coast'
FROM public.organisation AS org
JOIN public.profile AS profile_row ON profile_row.profile_id = org.profile_id
WHERE profile_row.email = 'sam@kowlooncare.hk';

INSERT INTO public.application (application_id, activity_id, profile_id)
VALUES
    ('b1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001'),
    ('b1000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002'),
    ('b1000000-0000-4000-8000-000000000006', 'c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000006'),
    ('b1000000-0000-4000-8000-000000000010', 'c1000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000010'),
    ('b1000000-0000-4000-8000-000000000003', 'c1000000-0000-4000-8000-000000000006', 'a1000000-0000-4000-8000-000000000003'),
    ('b1000000-0000-4000-8000-000000000005', 'c1000000-0000-4000-8000-000000000009', 'a1000000-0000-4000-8000-000000000005');

INSERT INTO public.application_preferred_timeslot (
    application_id,
    preferred_start_time,
    preferred_end_time
)
SELECT app.application_id,
       (activity.start_date + activity.start_time) AT TIME ZONE 'UTC',
       (activity.start_date + activity.end_time) AT TIME ZONE 'UTC'
FROM public.application AS app
JOIN public.activity AS activity ON activity.activity_id = app.activity_id
WHERE app.application_id IN (
    'b1000000-0000-4000-8000-000000000001',
    'b1000000-0000-4000-8000-000000000002',
    'b1000000-0000-4000-8000-000000000006',
    'b1000000-0000-4000-8000-000000000010',
    'b1000000-0000-4000-8000-000000000003',
    'b1000000-0000-4000-8000-000000000005'
);

NOTIFY pgrst, 'reload schema';
