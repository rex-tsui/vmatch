# Volunteer feedback

These three independent pages use the layouts supplied in `Volunteer_Feedback_Three_Independent_Pages.zip`. Existing pages and navigation have no new entry buttons.

| URL | Role | Purpose |
| --- | --- | --- |
| `/volunteer/feedback` | Volunteer | Choose an activity applied to and submit all eleven answers |
| `/volunteer/feedback/review` | Volunteer | Reload, view and edit own submissions |
| `/organisation/feedback` | Coordinator | View own organisation’s feedback, averages, distributions and individual answers |

Sign in with the appropriate role, then open the URL directly. New feedback starts with a separate, centrally positioned activity selection screen listing only activities the volunteer has applied to. Questions and Submit appear only after an explicit selection, including when the URL contains `?activity=ACTIVITY_ID`. Selecting an activity opens the question screen. Change activity returns to the selection screen and clears unsaved answers. Editing existing feedback keeps its original activity fixed. The project currently uses applications as eligibility evidence; it does not yet record confirmed attendance. The form and review pages link to each other. Each volunteer submits once per activity; subsequent changes use Edit Feedback.

The coordinator overview also starts with a separate, centrally positioned activity selection screen. Selecting an activity opens its statistics and individual feedback. Change activity closes any expanded answers and returns to the selection screen.

## Database setup

For an existing database, run **only** `supabase/volunteer-feedback.sql` in Supabase SQL Editor. The SQL dumps supplied as context are not migrations and must not be executed. For a new project, run `supabase/setup.sql` first, then `supabase/volunteer-feedback.sql`.

The migration supports the supplied existing `volunteer_feedback` schema. It adds a unique volunteer/activity index, timestamp trigger, and replaces policies on this table with role and ownership policies. If duplicate pairs already exist, it aborts without deleting records; review those records before retrying. Volunteers can insert only for activities they have applied to, read their own submissions, and update answers only. Coordinators can read feedback for activities belonging to their organisation. Anonymous access is denied. Clients cannot change the owner, activity or original submission date when editing.

Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` and restart the development server (or rebuild for hosting). All eleven answers are stored in `answers`; `rating` mirrors overall satisfaction, and `comment` mirrors the improvement comment. Reviews and dashboard data are fetched from Supabase when opened. Errors are displayed and never silently fall back to browser storage.

Without both keys, the pages show an explicit demo notice and use the existing sample accounts and activities. Maya can submit feedback for Community pantry packing. Demo records survive reloads in that browser and can be viewed by the sample coordinator. Demo feedback is not automatically uploaded when Supabase is configured.

No Supabase credentials were available during implementation. The live migration and database access policies require verification in the target Supabase project; automated persistence tests use the local adapter and a mocked Supabase client.

The feedback tests cover submit → reload → edit → coordinator review, wrong-role redirects, duplicate prevention, ownership checks, retry after a read error, and Supabase read/write payloads. The existing timetable suite also fails on the original repository baseline; existing lint errors are in `RequireRole.jsx`, `applicationsApi.js` and `CoordinatorTimetable.jsx`. Those files are outside this change.

## Database permission errors

An authenticated read against the Supabase project configured in the active Desktop copy confirmed that activities are readable but `volunteer_feedback` returns `42501: permission denied for table volunteer_feedback`. Run the complete `supabase/volunteer-feedback.sql` migration in that project's SQL Editor to install both the authenticated grants and ownership policies. Do not grant anonymous access or disable RLS. No remote schema or feedback records were changed during this diagnosis. Live feedback submission and editing still need verification after the migration is applied.
