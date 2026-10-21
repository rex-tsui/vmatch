# Vmatch

Vmatch is a mobile website that matches an organisation’s activities with volunteers who have the time and skills to join them.

A coordinator looks after one organisation, publishes activities, and keeps a record of who has registered. A volunteer looks for activities that fit their time and skills. Both roles use the same sign-in. After sign-in, the application opens the home screen for that person’s role.

## Status

Sprint 1 is the current work: sign-in, sign-up, and install on a phone.

Both roles can create an account, sign in, and see their home screen. A volunteer lands on My profile. A coordinator lands on Organization. The production build installs on a phone and opens those homes. Later sprints open in that same installed app.

```bash
npm install
npm run dev
```

The default layout is 402px wide, the iPhone 17 Pro portrait width. Narrower phones use the full screen.

Until both Supabase keys exist, accounts stay in the browser. Sample sign-in uses the password `goodtogether`:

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
