-- Align an existing application table with the date-specific application API.
-- Existing activity dates and times are used to backfill earlier applications.

ALTER TABLE public.application
    ADD COLUMN IF NOT EXISTS application_date timestamptz,
    ADD COLUMN IF NOT EXISTS prefered_start_time timestamptz,
    ADD COLUMN IF NOT EXISTS prefered_end_time timestamptz;

DO $$
DECLARE
    application_date_type text;
BEGIN
    SELECT data_type
    INTO application_date_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'application'
      AND column_name = 'application_date';

    IF application_date_type = 'date' THEN
        ALTER TABLE public.application
            ALTER COLUMN application_date TYPE timestamptz
            USING application_date::timestamp AT TIME ZONE 'UTC';
    END IF;
END;
$$;

UPDATE public.application AS app
SET application_date = activity.start_date::timestamp AT TIME ZONE 'UTC',
    prefered_start_time = (
        activity.start_date + coalesce(activity.start_time, time '00:00')
    ) AT TIME ZONE 'UTC',
    prefered_end_time = (
        activity.start_date + coalesce(activity.end_time, time '00:00')
    ) AT TIME ZONE 'UTC'
FROM public.activity AS activity
WHERE activity.activity_id = app.activity_id
  AND (
      app.application_date IS NULL
      OR app.prefered_start_time IS NULL
      OR app.prefered_end_time IS NULL
  );

ALTER TABLE public.application
    ALTER COLUMN application_date SET NOT NULL,
    ALTER COLUMN prefered_start_time SET NOT NULL,
    ALTER COLUMN prefered_end_time SET NOT NULL;

ALTER TABLE public.application
    DROP CONSTRAINT IF EXISTS application_activity_id_profile_id_key;

ALTER TABLE public.application
    DROP CONSTRAINT IF EXISTS application_activity_profile_date_key;

ALTER TABLE public.application
    ADD CONSTRAINT application_activity_profile_date_key
    UNIQUE (activity_id, profile_id, application_date);

ALTER TABLE public.application
    DROP CONSTRAINT IF EXISTS application_status_check;

ALTER TABLE public.application
    DROP COLUMN IF EXISTS status;
