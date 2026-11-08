import { createSupabaseFeedback } from './feedback.js'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseActivities } from './activitiesApi.js'
import { createSupabaseApplications } from './applicationsApi.js'
import { createLocalAccounts, validateOrganisationUpdate, validateProfileUpdate, validateSignUp } from './accounts.js'

export { editPath, homePath, signInPath, signUpPath } from './accounts.js'

export function hasSupabaseConfig() {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
}

export function createSupabaseClient() {
  if (!hasSupabaseConfig()) {
    return null
  }
  return createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
}

function joinNames(rows, key) {
  return rows
    .map((row) => row[key]?.name)
    .filter(Boolean)
    .join(' · ')
}

function sessionFromProfile(user, profile, organisation, links = {}) {
  const memberSince = profile?.created_at ? new Date(profile.created_at).getFullYear() : null
  return {
    id: user.id,
    email: profile?.email ?? user.email,
    role: profile?.profile_role,
    fullName: profile?.full_name ?? '',
    organisationName: organisation?.organisation_name ?? '',
    contactPerson: organisation?.contact_person ?? '',
    memberSince,
    causeIds: links.causeIds ?? [],
    districtIds: links.districtIds ?? [],
    skillIds: links.skillIds ?? [],
    languageIds: links.languageIds ?? [],
    weekdayIds: links.weekdayIds ?? [],
    timeOfDayIds: links.timeOfDayIds ?? [],
    districts: links.districts ?? '',
    causes: links.causes ?? '',
    skills: links.skills ?? '',
    languages: links.languages ?? '',
    days: links.days ?? '',
    timeOfDay: links.timeOfDay ?? '',
    about: profile?.about ?? '',
    experience: profile?.experience ?? '',
    yearFounded: organisation?.year_founded ? String(organisation.year_founded) : '',
    organisationCauses: organisation?.causes ?? '',
    community: organisation?.community ?? '',
    district: organisation?.district ?? '',
    address: organisation?.address ?? '',
    phone: organisation?.phone ?? '',
    contactEmail: organisation?.contact_email || profile?.email || user.email || '',
    organisationAbout: organisation?.about ?? '',
  }
}

async function loadProfileLinks(client, profileId) {
  const [
    { data: causeRows },
    { data: districtRows },
    { data: skillRows },
    { data: languageRows },
    { data: weekdayRows },
    { data: timeRows },
  ] = await Promise.all([
    client.from('profile_cause').select('cause_id, cause(name)').eq('profile_id', profileId),
    client.from('profile_district').select('district_id, district(name)').eq('profile_id', profileId),
    client.from('profile_skill').select('skill_id, skill(name)').eq('profile_id', profileId),
    client.from('profile_language').select('language_id, language(name)').eq('profile_id', profileId),
    client.from('profile_weekday').select('weekday_id, weekday(name, sort_order)').eq('profile_id', profileId),
    client.from('profile_time_of_day').select('time_of_day_id, time_of_day(name, sort_order)').eq('profile_id', profileId),
  ])

  const weekdaySorted = [...(weekdayRows ?? [])].sort(
    (left, right) => (left.weekday?.sort_order ?? 0) - (right.weekday?.sort_order ?? 0),
  )
  const timeSorted = [...(timeRows ?? [])].sort(
    (left, right) => (left.time_of_day?.sort_order ?? 0) - (right.time_of_day?.sort_order ?? 0),
  )

  return {
    causeIds: (causeRows ?? []).map((row) => row.cause_id),
    districtIds: (districtRows ?? []).map((row) => row.district_id),
    skillIds: (skillRows ?? []).map((row) => row.skill_id),
    languageIds: (languageRows ?? []).map((row) => row.language_id),
    weekdayIds: weekdaySorted.map((row) => row.weekday_id),
    timeOfDayIds: timeSorted.map((row) => row.time_of_day_id),
    causes: joinNames(causeRows ?? [], 'cause'),
    districts: joinNames(districtRows ?? [], 'district'),
    skills: joinNames(skillRows ?? [], 'skill'),
    languages: joinNames(languageRows ?? [], 'language'),
    days: weekdaySorted.map((row) => row.weekday?.name).filter(Boolean).join(' · '),
    timeOfDay: timeSorted.map((row) => row.time_of_day?.name).filter(Boolean).join(' · '),
  }
}

async function loadProfile(client, user) {
  const { data: profile, error } = await client
    .from('profile')
    .select('profile_role, full_name, email, created_at, about, experience')
    .eq('profile_id', user.id)
    .single()
  if (error) {
    throw new Error('This account has no profile yet.')
  }
  let organisation = null
  if (profile.profile_role === 'coordinator') {
    const { data } = await client
      .from('organisation')
      .select(
        'organisation_name, contact_person, year_founded, causes, community, district, address, phone, contact_email, about',
      )
      .eq('profile_id', user.id)
      .single()
    organisation = data
  }
  const links = profile.profile_role === 'volunteer' ? await loadProfileLinks(client, user.id) : {}
  return sessionFromProfile(user, profile, organisation, links)
}

export function createSupabaseAccounts(client) {
  return {
    feedback: createSupabaseFeedback(client),
    async getSession() {
      const { data } = await client.auth.getSession()
      if (!data.session?.user) {
        return null
      }
      return loadProfile(client, data.session.user)
    },
    async signIn({ email, password }) {
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        throw new Error('Email or password is incorrect.')
      }
      return loadProfile(client, data.user)
    },
    async signUp(input) {
      validateSignUp(input)
      const { data, error } = await client.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: {
            role: input.role,
            full_name: input.role === 'volunteer' ? input.fullName.trim() : input.contactPerson.trim(),
            organisation_name: input.organisationName.trim(),
            contact_person: input.contactPerson.trim(),
          },
        },
      })
      if (error) {
        throw new Error(error.message)
      }
      if (!data.session?.user) {
        throw new Error('Confirm your email, then sign in.')
      }
      return loadProfile(client, data.session.user)
    },
    async signOut() {
      await client.auth.signOut()
    },
    async updateProfile(input) {
      const user = await requireUser(client)
      const current = await loadProfile(client, user)
      if (current.role !== 'volunteer') {
        throw new Error('You can update only your own page.')
      }
      const page = validateProfileUpdate(input)
      const { error } = await client.rpc('save_volunteer_profile', {
        p_full_name: page.fullName,
        p_about: page.about,
        p_experience: page.experience,
        p_cause_ids: page.causeIds,
        p_district_ids: page.districtIds,
        p_skill_ids: page.skillIds,
        p_language_ids: page.languageIds,
        p_weekday_ids: page.weekdayIds,
        p_time_of_day_ids: page.timeOfDayIds,
      })
      if (error) {
        throw new Error('Your profile could not be saved.')
      }
      return loadProfile(client, user)
    },
    async updateOrganisation(input) {
      const user = await requireUser(client)
      const current = await loadProfile(client, user)
      if (current.role !== 'coordinator') {
        throw new Error('You can update only your own page.')
      }
      const page = validateOrganisationUpdate(input)
      const { error } = await client
        .from('organisation')
        .update({
          organisation_name: page.organisationName,
          contact_person: page.contactPerson,
          year_founded: page.yearFounded ? Number(page.yearFounded) : null,
          causes: page.organisationCauses,
          community: page.community,
          district: page.district,
          address: page.address,
          phone: page.phone,
          contact_email: page.contactEmail,
          about: page.organisationAbout,
        })
        .eq('profile_id', user.id)
      if (error) {
        throw new Error('Your organization could not be saved.')
      }
      if (page.fullName !== current.fullName) {
        const { error: nameError } = await client
          .from('profile')
          .update({ full_name: page.fullName })
          .eq('profile_id', user.id)
        if (nameError) {
          throw new Error('Your organization could not be saved.')
        }
      }
      return loadProfile(client, user)
    },
    activities: (() => {
      const applications = createSupabaseApplications(client)
      return createSupabaseActivities(client, applications)
    })(),
  }
}

async function requireUser(client) {
  const { data } = await client.auth.getUser()
  if (!data.user) {
    throw new Error('Sign in to update your page.')
  }
  return data.user
}

export function createAccounts(storage = globalThis.localStorage) {
  const client = createSupabaseClient()
  if (client) {
    return createSupabaseAccounts(client)
  }
  return createLocalAccounts(storage)
}
