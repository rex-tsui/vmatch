import { createClient } from '@supabase/supabase-js'
import { createLocalAccounts, validateSignUp } from './accounts.js'

export { homePath, signInPath, signUpPath } from './accounts.js'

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
  }
}

async function loadProfile(client, user) {
  const { data: profile, error } = await client
    .from('profile')
    .select('profile_role, full_name, email')
    .eq('profile_id', user.id)
    .single()
  if (error) {
    throw new Error('This account has no profile yet.')
  }
  let organisation = null
  if (profile.profile_role === 'coordinator') {
    const { data } = await client
      .from('organisation')
      .select('organisation_name, contact_person')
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
  }
}

export function createAccounts(storage = globalThis.localStorage) {
  const client = createSupabaseClient()
  if (client) {
    return createSupabaseAccounts(client)
  }
  return createLocalAccounts(storage)
}
