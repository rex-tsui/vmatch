import { normalizeApplicationTimeslots } from './applicationDates.js'

function dateTimestamp(date, time = '00:00') {
  return `${date}T${time}:00.000Z`
}

function timestampDate(value) {
  return value ? String(value).slice(0, 10) : ''
}

function timestampTime(value) {
  return value ? String(value).slice(11, 16) : null
}

function compareAvailability(left, right) {
  return (
    left.date.localeCompare(right.date) ||
    (left.startTime ?? '').localeCompare(right.startTime ?? '')
  )
}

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
        .select(
          'profile_id, profile(full_name), application_preferred_timeslot(timeslot_id, preferred_start_time, preferred_end_time)',
        )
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
        for (const timeslot of row.application_preferred_timeslot ?? []) {
          applicant.availability.push({
            date: timestampDate(timeslot.preferred_start_time),
            startTime: timestampTime(timeslot.preferred_start_time),
            endTime: timestampTime(timeslot.preferred_end_time),
          })
        }
        applicants.set(row.profile_id, applicant)
      }
      return [...applicants.values()].map((applicant) => ({
        ...applicant,
        availability: applicant.availability.sort(compareAvailability),
      }))
    },
    async listForVolunteer(activityId, profileId) {
      if (!profileId) return []
      const { data, error } = await client
        .from('application')
        .select(
          'application_id, application_preferred_timeslot(timeslot_id, preferred_start_time, preferred_end_time)',
        )
        .eq('activity_id', activityId)
        .eq('profile_id', profileId)
        .maybeSingle()
      if (error) {
        throw new Error('Your applications could not be loaded.')
      }
      return (data?.application_preferred_timeslot ?? [])
        .map((timeslot) => {
          const date = timestampDate(timeslot.preferred_start_time)
          return {
            id: timeslot.timeslot_id ?? `${data.application_id}:${date}:${timeslot.preferred_start_time}`,
            date,
            startTime: timestampTime(timeslot.preferred_start_time),
            endTime: timestampTime(timeslot.preferred_end_time),
          }
        })
        .sort(compareAvailability)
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
    async apply(activityId, session, dateChoices) {
      if (!session?.id) {
        throw new Error('Sign in as a volunteer to apply.')
      }
      const timeslots = normalizeApplicationTimeslots(dateChoices).map((choice) => ({
        preferred_start_time: dateTimestamp(choice.date, choice.startTime),
        preferred_end_time: dateTimestamp(choice.date, choice.endTime),
      }))
      const { error } = await client.rpc('submit_activity_application', {
        p_activity_id: activityId,
        p_preferred_timeslots: timeslots,
      })
      if (error) {
        if (error.code === '23505') {
          throw new Error('You have already applied to this activity.')
        }
        const reason =
          error.message || error.details || error.code
        throw new Error(
          reason ? `Application could not be saved: ${reason}` : 'Application could not be saved.',
        )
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
      const { data: application, error: applicationsError } = await client
        .from('application')
        .select(
          'application_preferred_timeslot(timeslot_id, preferred_start_time, preferred_end_time)',
        )
        .eq('activity_id', activityId)
        .eq('profile_id', profileId)
        .maybeSingle()
      if (applicationsError) {
        throw new Error('Applicant availability could not be loaded.')
      }
      return {
        ...profile,
        availability: (application?.application_preferred_timeslot ?? [])
          .map((timeslot) => ({
            date: timestampDate(timeslot.preferred_start_time),
            startTime: timestampTime(timeslot.preferred_start_time),
            endTime: timestampTime(timeslot.preferred_end_time),
          }))
          .sort(compareAvailability),
      }
    },
  }
}
