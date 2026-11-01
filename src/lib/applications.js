import { LOCAL_APPLICANT_PROFILES, applicantSummary } from './applicantProfiles.js'
import { normalizeApplicationDates } from './applicationDates.js'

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
    byPair.set(`${row.activityId}:${row.profileId}:${row.applicationDate ?? 'legacy'}`, row)
  }
  for (const row of extra) {
    byPair.set(`${row.activityId}:${row.profileId}:${row.applicationDate ?? 'legacy'}`, row)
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
      return new Set(
        allApplications(storage)
          .filter((row) => row.activityId === activityId)
          .map((row) => row.profileId),
      ).size
    },
    async listForActivity(activityId) {
      const byProfile = new Map()
      for (const row of allApplications(storage).filter((item) => item.activityId === activityId)) {
        const applicant = byProfile.get(row.profileId) ?? {
          profileId: row.profileId,
          name: '',
          summary: '',
          availability: [],
        }
        const profile = profileForApplicant(row.profileId)
        applicant.name = profile?.fullName ?? 'Volunteer'
        applicant.summary = profile ? applicantSummary(profile) : ''
        if (row.applicationDate) {
          applicant.availability.push({
            date: row.applicationDate,
            startTime: row.startTime,
            endTime: row.endTime,
            joining: row.joining,
          })
        }
        byProfile.set(row.profileId, applicant)
      }
      return [...byProfile.values()].map((applicant) => ({
        ...applicant,
        availability: applicant.availability.sort((left, right) =>
          left.date.localeCompare(right.date),
        ),
      }))
    },
    async listForVolunteer(activityId, profileId) {
      if (!profileId) return []
      const byDate = new Map()
      for (const row of allApplications(storage)) {
        if (row.activityId !== activityId || row.profileId !== profileId || !row.applicationDate) {
          continue
        }
        byDate.set(row.applicationDate, {
          id: row.applicationId,
          date: row.applicationDate,
          startTime: row.startTime ?? null,
          endTime: row.endTime ?? null,
        })
      }
      return [...byDate.values()].sort((left, right) => left.date.localeCompare(right.date))
    },
    async hasApplied(activityId, profileId) {
      if (!profileId) return false
      return allApplications(storage).some(
        (row) => row.activityId === activityId && row.profileId === profileId,
      )
    },
    async apply(activityId, session, dateChoices) {
      const profileId = session?.id
      if (!profileId || session?.role !== 'volunteer') {
        throw new Error('Sign in as a volunteer to apply.')
      }
      const dates = normalizeApplicationDates(dateChoices)
      if (await this.hasApplied(activityId, profileId)) {
        return
      }
      const extra = readExtra(storage)
      const applicationPrefix = `local-${Date.now()}`
      extra.push(
        ...dates
          .filter((choice) => choice.joining)
          .map((choice, index) => ({
            applicationId: `${applicationPrefix}-${index}`,
            activityId,
            profileId,
            applicationDate: choice.date,
            startTime: choice.startTime,
            endTime: choice.endTime,
            joining: true,
          })),
      )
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
      return {
        ...profile,
        availability: allApplications(storage)
          .filter(
            (row) =>
              row.activityId === activityId &&
              row.profileId === profileId &&
              row.applicationDate,
          )
          .map((row) => ({
            date: row.applicationDate,
            startTime: row.startTime,
            endTime: row.endTime,
            joining: row.joining,
          }))
          .sort((left, right) => left.date.localeCompare(right.date)),
      }
    },
  }
}
