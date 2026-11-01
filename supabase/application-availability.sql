-- Store one volunteer application choice for each activity date.
-- Run against an existing database after setup.sql.

ALTER TABLE public.application
    ADD COLUMN IF NOT EXISTS application_date date,
    ADD COLUMN IF NOT EXISTS start_time time,
    ADD COLUMN IF NOT EXISTS end_time time,
    ADD COLUMN IF NOT EXISTS joining boolean NOT NULL DEFAULT true;

UPDATE public.application AS app
SET application_date = activity.start_date,
    start_time = coalesce(app.start_time, activity.start_time),
    end_time = coalesce(app.end_time, activity.end_time)
FROM public.activity AS activity
WHERE activity.activity_id = app.activity_id
  AND app.application_date IS NULL;

ALTER TABLE public.application
    ALTER COLUMN application_date SET NOT NULL;

ALTER TABLE public.application
    DROP CONSTRAINT IF EXISTS application_activity_id_profile_id_key;

ALTER TABLE public.application
    DROP CONSTRAINT IF EXISTS application_activity_profile_date_key;

ALTER TABLE public.application
    DROP CONSTRAINT IF EXISTS application_not_joining_time_check;

ALTER TABLE public.application
    ADD CONSTRAINT application_activity_profile_date_key
    UNIQUE (activity_id, profile_id, application_date);

ALTER TABLE public.application
    ADD CONSTRAINT application_not_joining_time_check
    CHECK (joining OR (start_time IS NULL AND end_time IS NULL));
