# Database

Profile and activity share one `cause` table and one `district` table. A volunteer applies to an activity through `application` (one row per volunteer per activity). A profile links many causes and many districts. An activity has nullable `cause_id` and `district_id`. Skills, languages, weekdays, and times of day are profile links only.

`application` stores only the activity, volunteer, and submission record. Each date and preferred time selected by the volunteer is stored as a row in `application_preferred_timeslot`; the presence of that row means the volunteer is joining that timeslot. The submit function writes the application and its timeslots together. No date, time, or joining fields belong on `application`.

On **Create an activity**, **Open for applications** is the coordinator-facing label for `activity.published`. When `published` is true, volunteers see the activity under **Open for applications** and the detail badge reads **Open for applications**. When false, it stays off that list until published.

`activity.cover_key` is the bundled cover chosen on **Create an activity**. Allowed values are `pantry`, `garden`, `seniors`, `coast`, and `readers`. The app maps each id to a photo in `src/assets`. Null means the activity has no cover. This is not a file upload.

The diagram is the schema after the replaced columns are gone. `organisation` and `shift_assignment` are unchanged and are not shown.

```mermaid
erDiagram
  profile ||--o{ profile_cause : has
  profile ||--o{ profile_district : prefers
  profile ||--o{ profile_skill : has
  profile ||--o{ profile_language : speaks
  profile ||--o{ profile_weekday : available
  profile ||--o{ profile_time_of_day : prefers
  cause ||--o{ profile_cause : labels
  district ||--o{ profile_district : labels
  skill ||--o{ profile_skill : labels
  language ||--o{ profile_language : labels
  weekday ||--o{ profile_weekday : labels
  time_of_day ||--o{ profile_time_of_day : labels
  cause |o--o{ activity : classifies
  district |o--o{ activity : locates
  profile ||--o{ application : submits
  activity ||--o{ application : receives
  application ||--o{ application_preferred_timeslot : includes

  cause {
    bigint cause_id PK
    text name UK
    boolean active
  }
  district {
    bigint district_id PK
    text name UK
    boolean active
  }
  skill {
    bigint skill_id PK
    text name UK
    boolean active
  }
  language {
    bigint language_id PK
    text name UK
    boolean active
  }
  weekday {
    bigint weekday_id PK
    text name UK
    int sort_order
    boolean active
  }
  time_of_day {
    bigint time_of_day_id PK
    text name UK
    int sort_order
    boolean active
  }
  profile {
    uuid profile_id PK
    text profile_role
    text full_name
    text email
    timestamptz created_at
    text about
    text experience
  }
  activity {
    uuid activity_id PK
    bigint organisation_id FK
    uuid created_by FK
    bigint cause_id FK
    bigint district_id FK
    text title
    text description
    text place
    date start_date
    date end_date
    time start_time
    time end_time
    int capacity
    boolean published
    text cover_key
  }
  application {
    uuid application_id PK
    uuid activity_id FK
    uuid profile_id FK
    timestamptz created_at
  }
  application_preferred_timeslot {
    uuid timeslot_id PK
    uuid application_id FK
    timestamptz preferred_start_time
    timestamptz preferred_end_time
  }
```
