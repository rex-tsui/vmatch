# Vmatch agent instructions

Follow `docs/design-plan.md` for scope, wording, roles, screen names, sprints, colours, architecture, and the glossary. Take layout from the Figma wireframes linked in that file. When this file and the design plan disagree, follow the design plan.

## Current work

Build Sprint 4 only. Use the screens, goal, and demo written for that sprint in `docs/design-plan.md`, plus volunteer apply and coordinator applicant review: Open activities, Activity (volunteer), and Applicant. A volunteer can browse published activities and apply once per activity. A coordinator opens Applicant from Review on Activity detail. Leave photo and logo upload out. Change this section when the sprint changes.

## How to build

This repository is the `vmatch/` folder in the design plan. Keep the app here.

- Use the stack, colours, and access rules in the design plan.
- Put schema changes and Row Level Security policies in Supabase SQL. Do not add an application server.
- Show a sprint with sample data only while the Supabase keys are missing. Store those same records in Supabase once the keys exist.
- On screen labels, spell the group **Organization**, matching the Figma frames. In code identifiers, use `organisation`.
- Install, run, lint, and test with the scripts in `package.json`.

## Done

A sprint story is finished when the screen matches its Figma wireframe, the correct role can complete it, and the other role cannot open that screen. From Sprint 1, that build also installs on a phone and opens the sprint’s screens from the home screen.

If a Figma frame cannot be opened, stop and ask for that frame.
