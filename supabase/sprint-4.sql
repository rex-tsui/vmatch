-- Sprint 4: volunteer applications to activities.

CREATE TABLE IF NOT EXISTS public.application (
    application_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    activity_id uuid NOT NULL REFERENCES public.activity (activity_id) ON DELETE CASCADE,
    profile_id uuid NOT NULL REFERENCES public.profile (profile_id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (activity_id, profile_id)
);

ALTER TABLE public.application ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY application_select_coordinator ON public.application
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.activity AS activity_row
            JOIN public.organisation AS org ON org.organisation_id = activity_row.organisation_id
            JOIN public.profile AS coordinator ON coordinator.profile_id = org.profile_id
            WHERE activity_row.activity_id = application.activity_id
              AND coordinator.profile_id = auth.uid()
              AND coordinator.profile_role = 'coordinator'
        )
    );

GRANT SELECT, INSERT ON TABLE public.application TO authenticated;

CREATE POLICY profile_select_activity_applicant ON public.profile
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.application AS app
            JOIN public.activity AS activity_row ON activity_row.activity_id = app.activity_id
            JOIN public.organisation AS org ON org.organisation_id = activity_row.organisation_id
            WHERE app.profile_id = profile.profile_id
              AND org.profile_id = auth.uid()
        )
    );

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
