import { normalizeApplicationDates } from './applicationDates.js'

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
      const { data, error } = await client
        .from('application')
        .select('profile_id')
        .eq('activity_id', activityId)
      if (error) {
        throw new Error('Applications could not be loaded.')
      }
      return new Set((data ?? []).map((row) => row.profile_id)).size
    },
    async listForActivity(activityId) {
      const { data, error } = await client
        .from('application')
        .select('profile_id, application_date, start_time, end_time, joining, profile(full_name)')
        .eq('activity_id', activityId)
      if (error) {
        throw new Error('Applications could not be loaded.')
      }
      const applicants = new Map()
      for (const row of data ?? []) {
        const applicant = applicants.get(row.profile_id) ?? {
          profileId: row.profile_id,
          name: row.profile?.full_name ?? 'Volunteer',
          summary: '',
          availability: [],
        }
        if (row.application_date) {
          applicant.availability.push({
            date: row.application_date,
            startTime: row.start_time,
            endTime: row.end_time,
            joining: row.joining,
          })
        }
        applicants.set(row.profile_id, applicant)
      }
      return [...applicants.values()].map((applicant) => ({
        ...applicant,
        availability: applicant.availability.sort((left, right) =>
          left.date.localeCompare(right.date),
        ),
      }))
    },
    async hasApplied(activityId, profileId) {
      if (!profileId) return false
      const { data, error } = await client
        .from('application')
        .select('application_id')
        .eq('activity_id', activityId)
        .eq('profile_id', profileId)
        .limit(1)
        .maybeSingle()
      if (error) {
        throw new Error('Applications could not be loaded.')
      }
      return Boolean(data)
    },
    async apply(activityId, _session, dateChoices) {
      const user = await requireVolunteer()
      const dates = normalizeApplicationDates(dateChoices)
      const { error } = await client.from('application').upsert(
        dates.map((choice) => ({
          activity_id: activityId,
          profile_id: user.id,
          application_date: choice.date,
          start_time: choice.startTime,
          end_time: choice.endTime,
          joining: choice.joining,
        })),
        {
          onConflict: 'activity_id,profile_id,application_date',
          ignoreDuplicates: true,
        },
      )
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
      const profile = mapApplicantProfileJson(data)
      if (!profile) return null
      const { data: applications, error: applicationsError } = await client
        .from('application')
        .select('application_date, start_time, end_time, joining')
        .eq('activity_id', activityId)
        .eq('profile_id', profileId)
        .order('application_date', { ascending: true })
      if (applicationsError) {
        throw new Error('Applicant availability could not be loaded.')
      }
      return {
        ...profile,
        availability: (applications ?? []).map((row) => ({
          date: row.application_date,
          startTime: row.start_time,
          endTime: row.end_time,
          joining: row.joining,
        })),
      }
    },
  }
}
