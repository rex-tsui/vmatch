import { createSupabaseClient } from './supabase.js'
import { sampleVolunteerProfiles } from './timetable.js'

function fromRow(row) {
  if (
    typeof row.profile_id !== 'string' ||
    typeof row.full_name !== 'string' ||
    row.profile_role !== 'volunteer'
  ) {
    throw new Error('Volunteer profiles have an invalid format.')
  }
  return {
    id: row.profile_id,
    name: row.full_name,
    role: row.profile_role[0].toUpperCase() + row.profile_role.slice(1),
    districts: row.districts ?? '',
    skills: row.skills ?? '',
    languages: row.languages ?? '',
    causes: row.causes ?? '',
    days: row.days ?? '',
    timeOfDay: row.time_of_day ?? '',
    about: row.about ?? '',
    experience: row.experience ?? '',
  }
}

export function createVolunteerStore({ client = createSupabaseClient() } = {}) {
  return {
    async list() {
      if (!client) {
        return sampleVolunteerProfiles
      }

      const { data, error } = await client.rpc('list_volunteer_profiles')
      if (error) {
        throw new Error(`Volunteer profiles could not be loaded: ${error.message}`)
      }
      if (!Array.isArray(data)) {
        throw new Error('Volunteer profiles could not be loaded: the response was invalid.')
      }
      return data.map(fromRow)
    },
  }
}
