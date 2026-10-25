-- Sprint 2: the rest of the profile and organisation, for the edit screens.
-- Photo and logo files are not stored here.
-- member_since is set when the account is created. The owner cannot change it.
-- A blank contact_email means the organization page shows the sign-in email.

ALTER TABLE public.profile
ADD COLUMN member_since integer NOT NULL DEFAULT extract(
    YEAR FROM current_date
)::integer,
ADD COLUMN districts text NOT NULL DEFAULT '',
ADD COLUMN causes text NOT NULL DEFAULT '',
ADD COLUMN skills text NOT NULL DEFAULT '',
ADD COLUMN languages text NOT NULL DEFAULT '',
ADD COLUMN days text NOT NULL DEFAULT '',
ADD COLUMN time_of_day text NOT NULL DEFAULT '',
ADD COLUMN about text NOT NULL DEFAULT '',
ADD COLUMN experience text NOT NULL DEFAULT '';

ALTER TABLE public.profile
ADD CONSTRAINT profile_member_since_range
CHECK (member_since BETWEEN 2000 AND 2100);

ALTER TABLE public.organisation
ADD COLUMN year_founded integer,
ADD COLUMN causes text NOT NULL DEFAULT '',
ADD COLUMN community text NOT NULL DEFAULT '',
ADD COLUMN district text NOT NULL DEFAULT '',
ADD COLUMN address text NOT NULL DEFAULT '',
ADD COLUMN phone text NOT NULL DEFAULT '',
ADD COLUMN contact_email text NOT NULL DEFAULT '',
ADD COLUMN about text NOT NULL DEFAULT '';

ALTER TABLE public.organisation
ADD CONSTRAINT organisation_year_founded_range
CHECK (year_founded IS NULL OR year_founded BETWEEN 1800 AND 2100);

GRANT UPDATE (
    districts,
    causes,
    skills,
    languages,
    days,
    time_of_day,
    about,
    experience
) ON TABLE public.profile TO authenticated;

GRANT UPDATE (
    year_founded,
    causes,
    community,
    district,
    address,
    phone,
    contact_email,
    about
) ON TABLE public.organisation TO authenticated;
