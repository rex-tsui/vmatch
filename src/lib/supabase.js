import { createClient } from '@supabase/supabase-js'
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

function sessionFromProfile(user, profile, organisation) {
  return {
    id: user.id,
    email: profile?.email ?? user.email,
    role: profile?.profile_role,
    fullName: profile?.full_name ?? '',
    organisationName: organisation?.organisation_name ?? '',
    contactPerson: organisation?.contact_person ?? '',
    memberSince: profile?.member_since ?? null,
    districts: profile?.districts ?? '',
    causes: profile?.causes ?? '',
    skills: profile?.skills ?? '',
    languages: profile?.languages ?? '',
    days: profile?.days ?? '',
    timeOfDay: profile?.time_of_day ?? '',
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

async function loadProfile(client, user) {
  const { data: profile, error } = await client
    .from('profile')
    .select(
      'profile_role, full_name, email, member_since, districts, causes, skills, languages, days, time_of_day, about, experience',
    )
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
  return sessionFromProfile(user, profile, organisation)
}

export function createSupabaseAccounts(client) {
  return {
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
      const { error } = await client
        .from('profile')
        .update({
          full_name: page.fullName,
          districts: page.districts,
          causes: page.causes,
          skills: page.skills,
          languages: page.languages,
          days: page.days,
          time_of_day: page.timeOfDay,
          about: page.about,
          experience: page.experience,
        })
        .eq('profile_id', user.id)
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
