import { LOCAL_APPLICANT_PROFILES, applicantSummary } from './applicantProfiles.js'

const EXTRA_KEY = 'vmatch.applications'
const PANTRY_ACTIVITY_ID = 'pantry-packing'

const seedApplications = [
  { applicationId: 'seed-maya-pantry', activityId: PANTRY_ACTIVITY_ID, profileId: 'volunteer-maya' },
  { applicationId: 'seed-daniel-pantry', activityId: PANTRY_ACTIVITY_ID, profileId: 'applicant-daniel' },
  { applicationId: 'seed-priya-pantry', activityId: PANTRY_ACTIVITY_ID, profileId: 'applicant-priya' },
]

function readExtra(storage) {
  try {
    const raw = storage.getItem(EXTRA_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeExtra(storage, rows) {
  storage.setItem(EXTRA_KEY, JSON.stringify(rows))
}

function allApplications(storage) {
  const extra = readExtra(storage)
  const byPair = new Map()
  for (const row of seedApplications) {
    byPair.set(`${row.activityId}:${row.profileId}`, row)
  }
  for (const row of extra) {
    byPair.set(`${row.activityId}:${row.profileId}`, row)
  }
  return [...byPair.values()]
}

function normalizeApplicantProfile(profile) {
  if (!profile) return null
  return {
    profileId: profile.profileId ?? profile.id,
    fullName: profile.fullName,
    about: profile.about ?? '',
    experience: profile.experience ?? '',
    districts: profile.districts ?? '',
    causes: profile.causes ?? '',
    skills: profile.skills ?? '',
    languages: profile.languages ?? '',
    days: profile.days ?? '',
    timeOfDay: profile.timeOfDay ?? '',
  }
}

export function createLocalApplications(storage, resolveVolunteerProfile) {
  function profileForApplicant(profileId) {
    if (LOCAL_APPLICANT_PROFILES[profileId]) {
      return LOCAL_APPLICANT_PROFILES[profileId]
    }
    return resolveVolunteerProfile(profileId)
  }

  return {
    async countForActivity(activityId) {
      return allApplications(storage).filter((row) => row.activityId === activityId).length
    },
    async listForActivity(activityId) {
      return allApplications(storage)
        .filter((row) => row.activityId === activityId)
        .map((row) => {
          const profile = profileForApplicant(row.profileId)
          return {
            profileId: row.profileId,
            name: profile?.fullName ?? 'Volunteer',
            summary: profile ? applicantSummary(profile) : '',
          }
        })
    },
    async hasApplied(activityId, profileId) {
      if (!profileId) return false
      return allApplications(storage).some(
        (row) => row.activityId === activityId && row.profileId === profileId,
      )
    },
    async apply(activityId, session) {
      const profileId = session?.id
      if (!profileId || session?.role !== 'volunteer') {
        throw new Error('Sign in as a volunteer to apply.')
      }
      if (await this.hasApplied(activityId, profileId)) {
        return
      }
      const extra = readExtra(storage)
      extra.push({
        applicationId: `local-${Date.now()}`,
        activityId,
        profileId,
      })
      writeExtra(storage, extra)
    },
    async getApplicantProfile(activityId, profileId) {
      const applied = allApplications(storage).some(
        (row) => row.activityId === activityId && row.profileId === profileId,
      )
      if (!applied) {
        throw new Error('Applicant not found.')
      }
      const profile = normalizeApplicantProfile(profileForApplicant(profileId))
      if (!profile) {
        throw new Error('Applicant not found.')
      }
      return profile
    },
  }
}
