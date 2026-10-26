import { applicantSummary } from './applicantProfiles.js'

function mapApplicantProfileJson(data) {
  if (!data) return null
  return {
    profileId: data.profile_id,
    fullName: data.full_name,
    about: data.about ?? '',
    experience: data.experience ?? '',
    districts: (data.districts ?? []).join(' · '),
    causes: (data.causes ?? []).join(' · '),
    skills: (data.skills ?? []).join(' · '),
    languages: (data.languages ?? []).join(' · '),
    days: (data.days ?? []).join(' · '),
    timeOfDay: (data.time_of_day ?? []).join(' · '),
  }
}

export function createSupabaseApplications(client) {
  async function requireVolunteer() {
    const { data } = await client.auth.getUser()
    if (!data.user) {
      throw new Error('Sign in to apply.')
    }
    const { data: profile } = await client
      .from('profile')
      .select('profile_role')
      .eq('profile_id', data.user.id)
      .single()
    if (profile?.profile_role !== 'volunteer') {
      throw new Error('Sign in as a volunteer to apply.')
    }
    return data.user
  }

  return {
    async countForActivity(activityId) {
      const { count, error } = await client
        .from('application')
        .select('application_id', { count: 'exact', head: true })
        .eq('activity_id', activityId)
      if (error) {
        throw new Error('Applications could not be loaded.')
      }
      return count ?? 0
    },
    async listForActivity(activityId) {
      const { data, error } = await client
        .from('application')
        .select('profile_id, profile(full_name)')
        .eq('activity_id', activityId)
      if (error) {
        throw new Error('Applications could not be loaded.')
      }
      return (data ?? []).map((row) => ({
        profileId: row.profile_id,
        name: row.profile?.full_name ?? 'Volunteer',
        summary: '',
      }))
    },
    async hasApplied(activityId, profileId) {
      if (!profileId) return false
      const { data, error } = await client
        .from('application')
        .select('application_id')
        .eq('activity_id', activityId)
        .eq('profile_id', profileId)
        .maybeSingle()
      if (error) {
        throw new Error('Applications could not be loaded.')
      }
      return Boolean(data)
    },
    async apply(activityId) {
      const user = await requireVolunteer()
      const { error } = await client.from('application').insert({
        activity_id: activityId,
        profile_id: user.id,
      })
      if (error) {
        if (error.code === '23505') {
          return
        }
        throw new Error('Application could not be saved.')
      }
    },
    async getApplicantProfile(activityId, profileId) {
      const { data, error } = await client.rpc('get_activity_applicant_profile', {
        p_activity_id: activityId,
        p_profile_id: profileId,
      })
      if (error) {
        throw new Error('Applicant could not be loaded.')
      }
      return mapApplicantProfileJson(data)
    },
  }
}
