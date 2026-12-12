# Vmatch

Vmatch is a mobile website for coordinators and the volunteers who support them. It matches an organisation’s activities with people who have the time and skills to join them.

A coordinator looks after one organisation, publishes activities, and keeps a record of who has registered. A volunteer looks for activities that fit their time and skills. Both roles use the same sign-in. After sign-in, the application opens the home screen for that person’s role.

## Status

**Sprint 4** is the current work. A volunteer can browse open activities and apply once per activity. A coordinator can open an applicant’s profile from **Review** on Activity detail.

To try the flow: sign in as a volunteer, open **Open activities**, open an activity, and apply. Sign in as a coordinator, open **My activities** and Activity detail, then **Review** to see the applicant profile.

Photo and logo upload stay out for now. The production build installs on a phone and opens these screens; later sprints open in that same installed app.

On **My profile**, a volunteer picks causes, districts, skills, languages, days, and times of day from the shared lists. The profile shows those choices separated by a middle dot, for example `Saturday · Sunday`. Organisation fields on **Edit organization** stay as dotted text. Causes on activities and profiles are shown as tags.

The default layout is 402px wide (iPhone 17 Pro portrait). On narrower phones, the app uses the full screen width.

## Installation

You can install or reinstall Vmatch from this repository on a clean machine.

### Prerequisites

Node.js `^20.19.0` or `>=22.12.0` (required by Vite 7), npm, and a browser. For live data and sign-in through Supabase, create a Supabase project and put its API URL and anon key in `.env`.

### Steps

1. Copy or clone the project into a folder and open a terminal there.
2. Install dependencies:

```bash
npm install
```

3. Copy `.env.example` to `.env`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project (**Project settings → API**). Restart the dev server after changing `.env`.

4. **Set up the database** (pick one path):

   **New Supabase project** — Run [supabase/setup.sql](supabase/setup.sql) once in the SQL editor. It creates tables, row level security, and sample accounts. Do not run it on a database that already has this schema. Then run these files **in order** (they add later features that already exist in this repository—feedback, shifts, and shift assignments):

   - [supabase/volunteer-feedback.sql](supabase/volunteer-feedback.sql)
   - [supabase/shift-assignment.sql](supabase/shift-assignment.sql)
   - [supabase/volunteer-shift-assignments.sql](supabase/volunteer-shift-assignments.sql)

   **Existing Supabase project** — Do not rerun `setup.sql`. If application timeslots are missing, run [supabase/application-availability.sql](supabase/application-availability.sql) in the SQL editor. It installs the timeslot table and the atomic application-submit function. It does not migrate or delete existing application rows or drop legacy application columns. It adds a uniqueness constraint so each volunteer has at most one application per activity; resolve any duplicate rows manually before running it. Then run the three SQL files above if feedback and shift features are not yet applied.

5. **Without both environment keys**, sign-in uses two sample accounts stored in the browser (see **System details**). Published activities and coordinator tools still require a configured Supabase connection.

6. Start the dev server:

```bash
npm run dev
```

The dev server defaults to `http://localhost:5173`.

### Other checks

```bash
npm test
npm run lint
npm run build
```

Preview a production build locally with `npm run preview`.

### Install on a phone

Run `npm run build`, deploy the `dist` folder to HTTPS hosting (Cloudflare Pages or Netlify; [wrangler.jsonc](wrangler.jsonc) builds into `dist` for Cloudflare), open the site on the phone, and add Vmatch to the home screen. The PWA opens the same screens as in the browser.

## System details

These are **Vmatch application** sign-in details only. Usernames and passwords for hosting or database dashboards are not listed here.

Sign-in is email and password for both volunteers and coordinators. There is no separate admin account in the app. New passwords must be at least 6 characters when signing up.

**Sample password for every seeded database account:** `goodtogether`

After you run `supabase/setup.sql`, these accounts exist in Supabase Auth:

| Role | Email | Person / organisation |
| --- | --- | --- |
| Coordinator | hello@neighbourhood.hk | Alex Wong, Neighbourhood Collective |
| Coordinator | jamie@harbourhelpers.hk | Jamie Lee, Harbour Helpers |
| Coordinator | sam@kowlooncare.hk | Sam Taylor, Kowloon Care Network |
| Volunteer | maya.chan@email.com | Maya Chan |
| Volunteer | daniel.wu@email.com | Daniel Wu |
| Volunteer | lily.cheung@email.com | Lily Cheung |
| Volunteer | marcus.ho@email.com | Marcus Ho |
| Volunteer | nina.wong@email.com | Nina Wong |
| Volunteer | omar.hassan@email.com | Omar Hassan |
| Volunteer | fiona.lau@email.com | Fiona Lau |
| Volunteer | ethan.ng@email.com | Ethan Ng |
| Volunteer | grace.tam@email.com | Grace Tam |
| Volunteer | henry.yu@email.com | Henry Yu |

If Supabase keys are not set, only the browser demo accounts are available: volunteer `maya.chan@email.com` and coordinator `hello@neighbourhood.hk`, both with password `goodtogether`. Data you enter in that mode stays in the browser and is not uploaded when you later add Supabase keys.

## How we build it

The app is one React website in this folder. There is no application server. Data and sign-in go through Supabase, with Row Level Security.

| Part | Choice |
| --- | --- |
| App | React, Vite, React Router |
| Look | Tailwind CSS and daisyUI. Default width is 402px, the iPhone 17 Pro portrait viewport |
| Sign-in | Supabase Auth, email and password |
| Data | Supabase Postgres |
| Dates | date-fns |
| Hosting | Cloudflare Pages or Netlify, and one Supabase project |
| Install on a phone | vite-plugin-pwa from Sprint 1. Later sprints replace the cached shell. |

Screens are in English. On screen labels the group is spelled **Organization**. In code identifiers, use `organisation`.

## Sprints

Each sprint lasts one week and adds the smallest piece a person can use. A story is done when the screen matches its Figma wireframe, the correct role can complete it, and the other role cannot open that screen. From Sprint 1, that build also installs on a phone and opens the sprint’s screens from the home screen.

| Sprint | Goal |
| --- | --- |
| 1 | Sign in, sign up, open each home, and install the app on a phone |
| 2 | Each role can update their own page in the installed app |
| 3 | A coordinator can publish one activity and see who registered |
| 4 | A volunteer can look through open activities in the installed app |

Scope, screen names, colours, and the glossary are in [docs/design-plan.md](docs/design-plan.md).

Wireframes: [Volunteer app wireframes](https://www.figma.com/design/CgHj1798qvck1jyHJhFRE3/Volunteer-app-wireframes?node-id=71-2)

## Credits

Community story portraits on the guest home come from [Untitled UI’s free avatars](https://www.untitledui.com/avatars). The photos are sourced from Unsplash and Pexels and are free for commercial use under the [Unsplash license](https://unsplash.com/license) and the [Pexels license](https://www.pexels.com/license/). They are used in the app only, not republished as a UI kit.

| Story name | File | Photographer | Source |
| --- | --- | --- | --- |
| Elena Ho | `nicola-harris.jpg` | [Foto Sushi](https://unsplash.com/photos/jKuch64WZ_o) | Unsplash |
| Alex Wong | `olly-schroeder.jpg` | [Ketut Subiyanto](https://www.pexels.com/photo/man-wearing-his-black-suit-on-white-background-4965012/) | Pexels |
| Maya Chan | `katy-fuller.jpg` | [Đỗ Ngọc Tú Quyên](https://www.pexels.com/photo/photo-of-a-woman-smiling-1520760/) | Pexels |