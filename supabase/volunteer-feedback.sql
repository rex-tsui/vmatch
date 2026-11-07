-- Run after setup.sql, or against the existing schema supplied with this project.
-- This is the feedback migration, not the supplied context-only schema dump.
BEGIN;

CREATE TABLE IF NOT EXISTS public.volunteer_feedback (
    feedback_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id uuid NOT NULL REFERENCES public.profile(profile_id),
    activity_id uuid NOT NULL REFERENCES public.activity(activity_id),
    rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
    answers jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(answers) = 'object'),
    comment text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    last_update timestamptz NOT NULL DEFAULT now()
);

-- Stop rather than remove data if the existing table contains duplicate pairs.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.volunteer_feedback
        GROUP BY profile_id, activity_id HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate feedback exists for a volunteer/activity pair. Review existing records before installing this migration.';
    END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS volunteer_feedback_profile_activity_unique
ON public.volunteer_feedback (profile_id, activity_id);
CREATE INDEX IF NOT EXISTS volunteer_feedback_activity_idx
ON public.volunteer_feedback (activity_id);

CREATE OR REPLACE FUNCTION public.feedback_set_last_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
    NEW.last_update = now();
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS volunteer_feedback_set_last_update ON public.volunteer_feedback;
CREATE TRIGGER volunteer_feedback_set_last_update
BEFORE UPDATE ON public.volunteer_feedback
FOR EACH ROW EXECUTE FUNCTION public.feedback_set_last_update();

ALTER TABLE public.volunteer_feedback ENABLE ROW LEVEL SECURITY;

-- Replace policies on this table only: permissive old prototype policies must
-- not grant access alongside these ownership rules.
DO $$
DECLARE policy_row record;
BEGIN
    FOR policy_row IN
        SELECT policyname FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'volunteer_feedback'
    LOOP
        EXECUTE format('DROP POLICY %I ON public.volunteer_feedback', policy_row.policyname);
    END LOOP;
END;
$$;

CREATE POLICY feedback_select_volunteer ON public.volunteer_feedback
FOR SELECT TO authenticated
USING (
    profile_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.profile p
        WHERE p.profile_id = (SELECT auth.uid()) AND p.profile_role = 'volunteer'
    )
);

CREATE POLICY feedback_select_coordinator ON public.volunteer_feedback
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.activity a
        JOIN public.organisation o ON o.organisation_id = a.organisation_id
        JOIN public.profile p ON p.profile_id = o.profile_id
        WHERE a.activity_id = volunteer_feedback.activity_id
          AND o.profile_id = (SELECT auth.uid()) AND p.profile_role = 'coordinator'
    )
);

CREATE POLICY feedback_insert_volunteer ON public.volunteer_feedback
FOR INSERT TO authenticated
WITH CHECK (
    profile_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.profile p
        WHERE p.profile_id = (SELECT auth.uid()) AND p.profile_role = 'volunteer'
    )
    AND EXISTS (
        SELECT 1 FROM public.application app
        WHERE app.activity_id = volunteer_feedback.activity_id
          AND app.profile_id = (SELECT auth.uid())
    )
);

CREATE POLICY feedback_update_volunteer ON public.volunteer_feedback
FOR UPDATE TO authenticated
USING (
    profile_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.profile p
        WHERE p.profile_id = (SELECT auth.uid()) AND p.profile_role = 'volunteer'
    )
)
WITH CHECK (
    profile_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.profile p
        WHERE p.profile_id = (SELECT auth.uid()) AND p.profile_role = 'volunteer'
    )
);

REVOKE ALL ON TABLE public.volunteer_feedback FROM public, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.volunteer_feedback TO authenticated;
-- Ownership, activity and original submission date cannot be changed by clients.
GRANT UPDATE (rating, answers, comment) ON TABLE public.volunteer_feedback TO authenticated;

COMMIT;
