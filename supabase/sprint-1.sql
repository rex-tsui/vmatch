-- Sprint 1: account, role, and enough of the profile or organisation to show the home screen.
-- Naming follows the diagram: singular tables, {table}_id keys, foreign keys named
-- for the parent key, and last_update on every table.
-- profile_id stays uuid because it is the Supabase Auth user id.
-- organisation_id is bigint identity: an integer key, wide enough that it does not overflow.
-- last_update is timestamptz so it sorts and compares as a time.

CREATE TABLE public.profile (
    profile_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    profile_role text NOT NULL CHECK (
        profile_role IN ('volunteer', 'coordinator')
    ),
    full_name text NOT NULL,
    email text NOT NULL UNIQUE,
    last_update timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.organisation (
    organisation_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    profile_id uuid NOT NULL UNIQUE REFERENCES public.profile (
        profile_id
    ) ON DELETE CASCADE,
    organisation_name text NOT NULL,
    contact_person text NOT NULL,
    last_update timestamptz NOT NULL DEFAULT now()
);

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

ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation ENABLE ROW LEVEL SECURITY;

CREATE POLICY profile_select_own
ON public.profile
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = profile_id);

CREATE POLICY profile_update_own
ON public.profile
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = profile_id)
WITH CHECK ((SELECT auth.uid()) = profile_id);

CREATE POLICY organisation_select_own
ON public.organisation
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = profile_id);

CREATE POLICY organisation_update_own
ON public.organisation
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = profile_id)
WITH CHECK ((SELECT auth.uid()) = profile_id);

REVOKE ALL ON TABLE public.profile FROM public, anon, authenticated;
REVOKE ALL ON TABLE public.organisation FROM public, anon, authenticated;

GRANT SELECT ON TABLE public.profile TO authenticated;
GRANT UPDATE (full_name) ON TABLE public.profile TO authenticated;

GRANT SELECT ON TABLE public.organisation TO authenticated;
GRANT UPDATE (
    organisation_name, contact_person
) ON TABLE public.organisation TO authenticated;

REVOKE ALL ON SEQUENCE public.organisation_organisation_id_seq FROM public,
anon,
authenticated;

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

REVOKE ALL ON FUNCTION public.handle_new_user() FROM public,
anon,
authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- The Auth display name is read from user metadata. Keep it equal to profile.full_name.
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

REVOKE ALL ON FUNCTION public.sync_auth_display_name() FROM public,
anon,
authenticated;

CREATE TRIGGER profile_sync_auth_display_name
AFTER INSERT OR UPDATE OF full_name ON public.profile
FOR EACH ROW EXECUTE FUNCTION public.sync_auth_display_name();

UPDATE auth.users AS auth_user
SET
    raw_user_meta_data
    = coalesce(auth_user.raw_user_meta_data, '{}'::jsonb)
    || jsonb_build_object(
        'full_name', profile.full_name,
        'display_name', profile.full_name
    )
FROM public.profile AS profile
WHERE profile.profile_id = auth_user.id;
