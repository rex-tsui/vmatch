# Vmatch plan

Please follow this file for scope and wording. Keep the roles, screens, and the names as written here. The layout is in the Figma wireframes.

## Epic

For volunteer coordinators
Who struggle to find, schedule, and retain volunteers
Our mobile app
Is a volunteer matching platform
That will match organisational needs with volunteers' capacity and keep a fair timetable.

## Short description

*Vmatch* is a mobile website for coordinators and the volunteers who support them. A coordinator looks after one organisation, publishes activities, and keeps a record of who has registered. A volunteer looks for activities that fit their time and skills. Both roles use the same sign-in. After sign-in, the application opens the home screen for that person’s role.

An activity is the piece of work a volunteer joins, for example a community pantry or a reading session. It has a cause, a time, a place, and the number of people required. The timetable is fair when the application matches what the organisation needs with what each volunteer can give.

A coordinator can update the organisation page, publish an activity, and see who has registered. A volunteer can update their profile and photograph, and look through the open activities.

Figma: https://www.figma.com/design/CgHj1798qvck1jyHJhFRE3/Volunteer-app-wireframes?node-id=71-2

## Architecture

The application is one JavaScript website in the `vmatch/` folder. The team does not write its own server.

| Part | Choice |
| --- | --- |
| App | React, Vite, React Router |
| Look | Tailwind CSS and daisyUI. The page is about 402px wide, like a phone. |
| Sign-in | Supabase Auth, with email and password |
| Data | Supabase Postgres, read through the Supabase client |
| Access | Row Level Security. A volunteer can read and update their own rows. A coordinator can read activities, applications, and attendance for their organisation. |
| Dates | date-fns |
| Hosting | Cloudflare Pages or Netlify, and one Supabase project |
| Install on a phone | vite-plugin-pwa from Sprint 1. The installed app opens the same screens. Later sprints replace the cached shell when a new build is published. |

Colours:

- Buttons, links, the logo, the role badge, and the active tab: `#0F766E`
- Cause label, cause tag, and the photo caption: `#9A5B3C`, with tint `#F8F1EB`

The screens are in English only. Where the Supabase keys are not yet available, a sprint may be shown with sample data. The target store remains Supabase. Sprint 1 installs the website with those sample accounts. The service worker caches the app shell. It does not replace Supabase as the store.

Add records only when that sprint needs them.

| Sprint | What is stored |
| --- | --- |
| 1 | Account, role, and enough of the profile or organisation to show the home screen |
| 2 | The rest of the profile and organisation, for the edit and settings screens |
| 3 | Activity, and the volunteers shown on Activity detail |
| 4 | No new records. Volunteer open activities uses the activities from Sprint 3. |
| Later | Attendance, volunteer feedback, weekly hour cap, personal limits, and shift assignment for the fair timetable |

## Sprints

Each sprint lasts one week. Each sprint adds the smallest piece that a person can use. Build only the screens on the high-fidelity Figma page.

A sprint story is finished when the screen matches the Figma wireframe, the correct role can complete it, and the other role cannot open that screen. From Sprint 1, that build also installs on a phone and opens the sprint’s screens from the home screen.

**Sprint 1 — Sign-in, sign-up, and install.**
Screens: Volunteer sign-in, Volunteer sign-up, Volunteer profile, Coordinator sign-in, Coordinator sign-up, Organization.
Goal: both roles can create an account, sign in, and see their home screen. The build installs on a phone and opens those homes. Until the Supabase keys exist, those accounts are sample data. The same screens use Supabase once the keys exist.
Demo: sign up as a volunteer and land on Volunteer profile. Sign up as a coordinator and land on Organization. Sign in again and reach the same screen. Add the site to the phone home screen and open each home from there.

**Sprint 2 — update your page.**
Screens: Volunteer edit profile, Volunteer account settings, Edit organization, Coordinator account settings.
Goal: each role can change their own page. These screens open in the installed app.
Demo: change the basic information, and change the photo or logo. Open the updated page from the phone home screen.

**Sprint 3 — publish one activity.**
Screens: My activities, Create an activity, Activity detail.
Goal: a coordinator can add one activity and see who has registered. My activities opens in the installed app.
Demo: from the home screen, open My activities, add an activity, and open Activity detail to see the registered volunteers.

**Sprint 4 — the volunteer’s list.**
Screens: Volunteer open activities.
Goal: a volunteer can look through the activities that are open, in the installed app.
Demo: from the home screen, sign in as a volunteer and open the list. The activity from Sprint 3 is on it.

On every signed-in screen, a volunteer sees Profile, Activities, and Timetable. A coordinator sees Organization, Activities, and Timetable. The active icon and its label use the button colour. Timetable is the label drawn in Figma. These sprints do not add a page for it.

## Glossary

Use these words on the screens and in the code. One concept keeps one name.

| Term           | Meaning                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Activity       | The work a volunteer joins. It has a cause, a time, a place, and a number of people required.                                                             |
| Application    | A volunteer’s request to join one activity. They may cancel it before attendance is recorded.                                                             |
| Attendance     | The note that a volunteer came. The volunteer checks in. The coordinator records attendance.                                                              |
| Volunteer      | A person who gives their time. Their home screen is Volunteer profile.                                                                                    |
| Coordinator    | A person who publishes activities for one organisation. Their home screen is Organization.                                                                |
| Organisation   | The group the coordinator represents. The Figma frames spell this Organization.                                                                           |
| Timetable      | A label on the bottom bar in the wireframes. There is no timetable screen in the Figma file, so these sprints do not build one.                           |
| Cause          | What the activity is about, such as food security or the environment. Use the subject colour, not the button colour.                                      |
| Fair timetable | Matching an organisation’s need with a volunteer’s capacity, without a score or a rank. This is later work, because that screen is not in the Figma file. |
| Upper row      | The first stories on `Week_1/User Story Map.png`. These sprints cover only the ones that already have a Figma screen.                                     |
| Lower row      | The later stories on the map: matching index, volunteer selection, assign shifts, coordinator feedback, and add to calendar.                              |
