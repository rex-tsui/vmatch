-- Install application timeslots without migrating or deleting existing applications.

DO $$
BEGIN
    IF to_regclass('public.application_preferred_timeslots') IS NOT NULL
       AND to_regclass('public.application_preferred_timeslot') IS NULL THEN
        ALTER TABLE public.application_preferred_timeslots
            RENAME TO application_preferred_timeslot;
    END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS public.application_preferred_timeslot (
    timeslot_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id uuid NOT NULL
        REFERENCES public.application (application_id) ON DELETE CASCADE,
    preferred_start_time timestamptz NOT NULL,
    preferred_end_time timestamptz NOT NULL,
    CONSTRAINT application_preferred_timeslot_time_order
        CHECK (preferred_end_time > preferred_start_time),
    CONSTRAINT application_preferred_timeslot_unique
        UNIQUE (application_id, preferred_start_time, preferred_end_time)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.application'::regclass
          AND contype = 'u'
          AND conkey = ARRAY[
              (
                  SELECT attnum
                  FROM pg_attribute
                  WHERE attrelid = 'public.application'::regclass
                    AND attname = 'activity_id'
                    AND NOT attisdropped
              ),
              (
                  SELECT attnum
                  FROM pg_attribute
                  WHERE attrelid = 'public.application'::regclass
                    AND attname = 'profile_id'
                    AND NOT attisdropped
              )
          ]
    ) THEN
        ALTER TABLE public.application
            ADD CONSTRAINT application_activity_profile_key
            UNIQUE (activity_id, profile_id);
    END IF;
END;
$$;

ALTER TABLE public.application_preferred_timeslot ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS application_preferred_timeslots_select_own
ON public.application_preferred_timeslot;
DROP POLICY IF EXISTS application_preferred_timeslot_select_own
ON public.application_preferred_timeslot;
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

DROP POLICY IF EXISTS application_preferred_timeslots_insert_own
ON public.application_preferred_timeslot;
DROP POLICY IF EXISTS application_preferred_timeslot_insert_own
ON public.application_preferred_timeslot;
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

DROP POLICY IF EXISTS application_preferred_timeslots_select_coordinator
ON public.application_preferred_timeslot;
DROP POLICY IF EXISTS application_preferred_timeslot_select_coordinator
ON public.application_preferred_timeslot;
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

GRANT SELECT, INSERT ON TABLE public.application_preferred_timeslot TO authenticated;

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

NOTIFY pgrst, 'reload schema';
