-- Sprint 2: the rest of the profile and organisation, for the edit screens.
-- Photo and logo files are not stored here.
-- member_since is set when the account is created. The owner cannot change it.
-- A blank contact_email means the organization page shows the sign-in email.

alter table public.profile
    add column member_since integer not null default extract(year from current_date)::integer,
    add column districts text not null default '',
    add column causes text not null default '',
    add column skills text not null default '',
    add column languages text not null default '',
    add column days text not null default '',
    add column time_of_day text not null default '',
    add column about text not null default '',
    add column experience text not null default '';

alter table public.profile
    add constraint profile_member_since_range
    check (member_since between 2000 and 2100);

alter table public.organisation
    add column year_founded integer,
    add column causes text not null default '',
    add column community text not null default '',
    add column district text not null default '',
    add column address text not null default '',
    add column phone text not null default '',
    add column contact_email text not null default '',
    add column about text not null default '';

alter table public.organisation
    add constraint organisation_year_founded_range
    check (year_founded is null or year_founded between 1800 and 2100);

grant update (
    districts,
    causes,
    skills,
    languages,
    days,
    time_of_day,
    about,
    experience
) on table public.profile to authenticated;

grant update (
    year_founded,
    causes,
    community,
    district,
    address,
    phone,
    contact_email,
    about
) on table public.organisation to authenticated;
