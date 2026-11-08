# Vmatch

Vmatch is a mobile website that matches an organisation’s activities with volunteers who have the time and skills to join them.

A coordinator looks after one organisation, publishes activities, and keeps a record of who has registered. A volunteer looks for activities that fit their time and skills. Both roles use the same sign-in. After sign-in, the application opens the home screen for that person’s role.

## Status

Sprint 4 is the current work: a volunteer can browse open activities and apply; a coordinator can open an applicant’s profile from Activity detail.

From the home screen, sign in as a volunteer, open Open activities, open an activity, and apply. Sign in as a coordinator, open My activities and Activity detail, then Review to see the applicant profile. Photo and logo upload stay out for now. The production build installs on a phone and opens these screens. Later sprints open in that same installed app.

On My profile, a volunteer picks causes, districts, skills, languages, days, and times of day from the shared lists. The profile shows those choices separated by a dot, for example `Saturday · Sunday`. Organisation fields on Edit organization stay as dotted text. Causes on activities and profiles are shown as tags.

```bash
npm install
npm run dev
```

Other checks:

```bash
npm test
npm run lint
npm run build
```

The default layout is 402px wide, the iPhone 17 Pro portrait width. Narrower phones use the full screen.

Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. On a **new** Supabase project, run `supabase/setup.sql` once in the SQL editor (it creates tables and sample data; do not run it on a database that already has this schema). For an existing project, run `supabase/application-availability.sql` in the SQL editor to install the timeslot table and atomic application-submit function. It does not migrate or delete existing application rows or drop legacy application columns. It adds a uniqueness constraint for one application per activity and volunteer; resolve any duplicate rows manually before running it. Until both keys exist, accounts stay in the browser. Sample sign-in uses the password `goodtogether`:

- Volunteer: maya.chan@email.com
- Coordinator: hello@neighbourhood.hk

## How we build it

One React website in this folder. There is no application server. Data and sign-in go through Supabase, with Row Level Security.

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

Each sprint lasts one week and adds the smallest piece a person can use. A story is finished when the screen matches its Figma wireframe, the correct role can complete it, and the other role cannot open that screen. From Sprint 1, that build also installs on a phone and opens the sprint’s screens from the home screen.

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
