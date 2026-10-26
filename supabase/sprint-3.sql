-- Sprint 3: shared lookup vocabularies for profile and activity.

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

CREATE OR REPLACE FUNCTION public.split_profile_tokens(p_value text)
RETURNS TABLE (token text)
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  select trim(both from part) as token
  from regexp_split_to_table(coalesce(p_value, ''), '[·,]') as part
  where trim(both from part) <> '';
$$;

CREATE OR REPLACE FUNCTION public.vocabulary_cause_name(p_token text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
declare
  normalized text := lower(trim(p_token));
begin
  if normalized = '' then
    return null;
  end if;
  if normalized in ('探訪', 'home visits', 'home visit') then
    return null;
  end if;
  return case normalized
    when 'environment' then 'Environment'
    when 'food security' then 'Food security'
    when 'older adults' then 'Older adults'
    when 'education' then 'Education'
    when 'speaking' then 'Speaking'
    else trim(p_token)
  end;
end;
$$;

CREATE OR REPLACE FUNCTION public.vocabulary_district_name(p_token text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
declare
  normalized text := lower(trim(p_token));
begin
  if normalized = '' then
    return null;
  end if;
  return case normalized
    when 'central' then 'Central and Western'
    when 'admiralty' then 'Central and Western'
    when 'lam tin' then 'Kwun Tong'
    when 'nt' then 'NT'
    when 'north' then 'North'
    when 'sham shui po' then 'Sham Shui Po'
    when 'kowloon city' then 'Kowloon City'
    when 'sai kung' then 'Sai Kung'
    else trim(p_token)
  end;
end;
$$;

CREATE OR REPLACE FUNCTION public.vocabulary_skill_name(p_token text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
declare
  normalized text := lower(trim(p_token));
begin
  if normalized = '' then
    return null;
  end if;
  return case normalized
    when 'first aid' then 'First aid'
    when 'academic teaching' then 'Academic tutoring'
    when 'programming' then 'IT support'
    when 'cooking' then 'Food preparation'
    when '探訪' then 'Home visits'
    else trim(p_token)
  end;
end;
$$;

CREATE OR REPLACE FUNCTION public.vocabulary_weekday_name(p_token text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
declare
  normalized text := lower(trim(p_token));
begin
  if normalized = '' then
    return null;
  end if;
  return case normalized
    when 'mon' then 'Monday'
    when 'tue' then 'Tuesday'
    when 'wed' then 'Wednesday'
    when 'thu' then 'Thursday'
    when 'fri' then 'Friday'
    when 'sat' then 'Saturday'
    when 'sun' then 'Sunday'
    when 'sunday' then 'Sunday'
    else initcap(trim(p_token))
  end;
end;
$$;

CREATE OR REPLACE FUNCTION public.ensure_cause_id(p_name text, p_active boolean DEFAULT true)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  found_id bigint;
begin
  select cause_id into found_id
  from public.cause
  where lower(name) = lower(p_name);
  if found_id is not null then
    return found_id;
  end if;
  insert into public.cause (name, active)
  values (p_name, p_active)
  returning cause_id into found_id;
  return found_id;
end;
$$;

CREATE OR REPLACE FUNCTION public.ensure_district_id(p_name text, p_active boolean DEFAULT true)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  found_id bigint;
begin
  select district_id into found_id
  from public.district
  where lower(name) = lower(p_name);
  if found_id is not null then
    return found_id;
  end if;
  insert into public.district (name, active)
  values (p_name, p_active)
  returning district_id into found_id;
  return found_id;
end;
$$;

CREATE OR REPLACE FUNCTION public.ensure_skill_id(p_name text, p_active boolean DEFAULT true)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  found_id bigint;
begin
  select skill_id into found_id
  from public.skill
  where lower(name) = lower(p_name);
  if found_id is not null then
    return found_id;
  end if;
  insert into public.skill (name, active)
  values (p_name, p_active)
  returning skill_id into found_id;
  return found_id;
end;
$$;

CREATE OR REPLACE FUNCTION public.ensure_language_id(p_name text)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  found_id bigint;
begin
  select language_id into found_id
  from public.language
  where lower(name) = lower(p_name);
  if found_id is not null then
    return found_id;
  end if;
  insert into public.language (name, active)
  values (p_name, true)
  returning language_id into found_id;
  return found_id;
end;
$$;

CREATE OR REPLACE FUNCTION public.ensure_weekday_id(p_name text)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  found_id bigint;
begin
  select weekday_id into found_id
  from public.weekday
  where lower(name) = lower(p_name);
  if found_id is not null then
    return found_id;
  end if;
  insert into public.weekday (name, sort_order, active)
  values (p_name, 99, false)
  returning weekday_id into found_id;
  return found_id;
end;
$$;

CREATE OR REPLACE FUNCTION public.ensure_time_of_day_id(p_name text)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  found_id bigint;
begin
  select time_of_day_id into found_id
  from public.time_of_day
  where lower(name) = lower(p_name);
  if found_id is not null then
    return found_id;
  end if;
  insert into public.time_of_day (name, sort_order, active)
  values (p_name, 99, false)
  returning time_of_day_id into found_id;
  return found_id;
end;
$$;

CREATE OR REPLACE FUNCTION public.lookup_cause_id(p_token text)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  canonical text := public.vocabulary_cause_name(p_token);
  found_id bigint;
  seeded boolean;
begin
  if canonical is null then
    return null;
  end if;
  select cause_id into found_id
  from public.cause
  where lower(name) = lower(canonical);
  if found_id is not null then
    return found_id;
  end if;
  select exists (
    select 1 from public.cause where lower(name) = lower(canonical) and active
  ) into seeded;
  if seeded then
    return public.ensure_cause_id(canonical, true);
  end if;
  return public.ensure_cause_id(canonical, false);
end;
$$;

CREATE OR REPLACE FUNCTION public.lookup_district_id(p_token text)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  canonical text := public.vocabulary_district_name(p_token);
  found_id bigint;
  seeded boolean;
begin
  if canonical is null then
    return null;
  end if;
  select district_id into found_id
  from public.district
  where lower(name) = lower(canonical);
  if found_id is not null then
    return found_id;
  end if;
  select exists (
    select 1 from public.district where lower(name) = lower(canonical) and active
  ) into seeded;
  if seeded then
    return public.ensure_district_id(canonical, true);
  end if;
  return public.ensure_district_id(canonical, false);
end;
$$;

CREATE OR REPLACE FUNCTION public.lookup_skill_id(p_token text)
RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
declare
  canonical text := public.vocabulary_skill_name(p_token);
  found_id bigint;
  seeded boolean;
begin
  if canonical is null then
    return null;
  end if;
  select skill_id into found_id
  from public.skill
  where lower(name) = lower(canonical);
  if found_id is not null then
    return found_id;
  end if;
  select exists (
    select 1 from public.skill where lower(name) = lower(canonical) and active
  ) into seeded;
  if seeded then
    return public.ensure_skill_id(canonical, true);
  end if;
  return public.ensure_skill_id(canonical, false);
end;
$$;

DO $$
declare
  profile_row record;
  token_row record;
  link_id bigint;
begin
  for profile_row in select profile_id, causes, districts, skills, languages, days, time_of_day from public.profile loop
    for token_row in select token from public.split_profile_tokens(profile_row.causes) loop
      if lower(trim(token_row.token)) in ('探訪', 'home visits', 'home visit') then
        link_id := public.lookup_skill_id(token_row.token);
        if link_id is not null then
          insert into public.profile_skill (profile_id, skill_id)
          values (profile_row.profile_id, link_id)
          on conflict do nothing;
        end if;
      else
        link_id := public.lookup_cause_id(token_row.token);
        if link_id is not null then
          insert into public.profile_cause (profile_id, cause_id)
          values (profile_row.profile_id, link_id)
          on conflict do nothing;
        end if;
      end if;
    end loop;

    for token_row in select token from public.split_profile_tokens(profile_row.districts) loop
      link_id := public.lookup_district_id(token_row.token);
      if link_id is not null then
        insert into public.profile_district (profile_id, district_id)
        values (profile_row.profile_id, link_id)
        on conflict do nothing;
      end if;
    end loop;

    for token_row in select token from public.split_profile_tokens(profile_row.skills) loop
      link_id := public.lookup_skill_id(token_row.token);
      if link_id is not null then
        insert into public.profile_skill (profile_id, skill_id)
        values (profile_row.profile_id, link_id)
        on conflict do nothing;
      end if;
    end loop;

    for token_row in select token from public.split_profile_tokens(profile_row.languages) loop
      link_id := public.ensure_language_id(trim(token_row.token));
      if link_id is not null then
        insert into public.profile_language (profile_id, language_id)
        values (profile_row.profile_id, link_id)
        on conflict do nothing;
      end if;
    end loop;

    for token_row in select token from public.split_profile_tokens(profile_row.days) loop
      link_id := public.ensure_weekday_id(public.vocabulary_weekday_name(token_row.token));
      if link_id is not null then
        insert into public.profile_weekday (profile_id, weekday_id)
        values (profile_row.profile_id, link_id)
        on conflict do nothing;
      end if;
    end loop;

    for token_row in select token from public.split_profile_tokens(profile_row.time_of_day) loop
      link_id := public.ensure_time_of_day_id(trim(token_row.token));
      if link_id is not null then
        insert into public.profile_time_of_day (profile_id, time_of_day_id)
        values (profile_row.profile_id, link_id)
        on conflict do nothing;
      end if;
    end loop;
  end loop;
end;
$$;

ALTER TABLE public.activity
ADD COLUMN cause_id bigint REFERENCES public.cause (cause_id) ON DELETE RESTRICT,
ADD COLUMN district_id bigint REFERENCES public.district (district_id) ON DELETE RESTRICT;

UPDATE public.activity AS activity_row
SET cause_id = public.lookup_cause_id(activity_row.cause)
WHERE coalesce(activity_row.cause, '') <> '';

UPDATE public.activity AS activity_row
SET district_id = public.lookup_district_id(activity_row.district)
WHERE coalesce(activity_row.district, '') <> '';

ALTER TABLE public.activity
DROP COLUMN cause,
DROP COLUMN district;

ALTER TABLE public.profile
ADD COLUMN created_at timestamptz;

UPDATE public.profile
SET created_at = make_timestamptz(member_since, 1, 1, 0, 0, 0, 'Asia/Hong_Kong');

ALTER TABLE public.profile
ALTER COLUMN created_at SET NOT NULL,
ALTER COLUMN created_at SET DEFAULT now();

ALTER TABLE public.profile
DROP CONSTRAINT profile_member_since_range;

ALTER TABLE public.profile
DROP COLUMN member_since,
DROP COLUMN districts,
DROP COLUMN causes,
DROP COLUMN skills,
DROP COLUMN languages,
DROP COLUMN days,
DROP COLUMN time_of_day;

ALTER TABLE public.profile
DROP CONSTRAINT profile_email_key;

CREATE UNIQUE INDEX profile_email_lower_unique ON public.profile (lower(email));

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

CREATE POLICY cause_select_authenticated ON public.cause
FOR SELECT TO authenticated USING (true);

CREATE POLICY district_select_authenticated ON public.district
FOR SELECT TO authenticated USING (true);

CREATE POLICY skill_select_authenticated ON public.skill
FOR SELECT TO authenticated USING (true);

CREATE POLICY language_select_authenticated ON public.language
FOR SELECT TO authenticated USING (true);

CREATE POLICY weekday_select_authenticated ON public.weekday
FOR SELECT TO authenticated USING (true);

CREATE POLICY time_of_day_select_authenticated ON public.time_of_day
FOR SELECT TO authenticated USING (true);

CREATE POLICY profile_cause_select_own ON public.profile_cause
FOR SELECT TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_cause_insert_own ON public.profile_cause
FOR INSERT TO authenticated
WITH CHECK (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_cause_delete_own ON public.profile_cause
FOR DELETE TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_district_select_own ON public.profile_district
FOR SELECT TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_district_insert_own ON public.profile_district
FOR INSERT TO authenticated
WITH CHECK (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_district_delete_own ON public.profile_district
FOR DELETE TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_skill_select_own ON public.profile_skill
FOR SELECT TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_skill_insert_own ON public.profile_skill
FOR INSERT TO authenticated
WITH CHECK (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_skill_delete_own ON public.profile_skill
FOR DELETE TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_language_select_own ON public.profile_language
FOR SELECT TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_language_insert_own ON public.profile_language
FOR INSERT TO authenticated
WITH CHECK (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_language_delete_own ON public.profile_language
FOR DELETE TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_weekday_select_own ON public.profile_weekday
FOR SELECT TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_weekday_insert_own ON public.profile_weekday
FOR INSERT TO authenticated
WITH CHECK (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_weekday_delete_own ON public.profile_weekday
FOR DELETE TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_time_of_day_select_own ON public.profile_time_of_day
FOR SELECT TO authenticated
USING (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_time_of_day_insert_own ON public.profile_time_of_day
FOR INSERT TO authenticated
WITH CHECK (profile_id = (SELECT auth.uid()));

CREATE POLICY profile_time_of_day_delete_own ON public.profile_time_of_day
FOR DELETE TO authenticated
USING (profile_id = (SELECT auth.uid()));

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

GRANT UPDATE (cause_id, district_id) ON TABLE public.activity TO authenticated;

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
    text,
    text,
    text,
    bigint[],
    bigint[],
    bigint[],
    bigint[],
    bigint[],
    bigint[]
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_volunteer_profile(
    text,
    text,
    text,
    bigint[],
    bigint[],
    bigint[],
    bigint[],
    bigint[],
    bigint[]
) TO authenticated;

REVOKE ALL ON FUNCTION public.split_profile_tokens(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.vocabulary_cause_name(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.vocabulary_district_name(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.vocabulary_skill_name(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.vocabulary_weekday_name(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_cause_id(text, boolean) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_district_id(text, boolean) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_skill_id(text, boolean) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_language_id(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_weekday_id(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_time_of_day_id(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.lookup_cause_id(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.lookup_district_id(text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.lookup_skill_id(text) FROM public, anon, authenticated;

-- Bundled activity cover id (pantry, garden, seniors, coast, readers); resolved in the app.
ALTER TABLE public.activity
  ADD COLUMN IF NOT EXISTS cover_key text;

GRANT SELECT (cover_key), INSERT (cover_key), UPDATE (cover_key)
  ON TABLE public.activity TO authenticated;
