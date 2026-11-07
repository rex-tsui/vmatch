import { LOCAL_APPLICANT_PROFILES, applicantSummary } from './applicantProfiles.js'
import { normalizeApplicationTimeslots } from './applicationDates.js'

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

function compareAvailability(left, right) {
  return (
    left.date.localeCompare(right.date) ||
    (left.startTime ?? '').localeCompare(right.startTime ?? '')
  )
}

function allApplications(storage) {
  const extra = readExtra(storage)
  const byPair = new Map()
  for (const row of [...seedApplications, ...extra]) {
    const key = `${row.activityId}:${row.profileId}`
    const application = byPair.get(key) ?? {
      applicationId: row.applicationId,
      activityId: row.activityId,
      profileId: row.profileId,
      timeslots: [],
    }
    if (row.applicationDate && row.joining !== false) {
      application.timeslots.push({
        date: row.applicationDate,
        startTime: row.startTime ?? null,
        endTime: row.endTime ?? null,
      })
    }
    for (const timeslot of row.timeslots ?? []) {
      if (timeslot.joining !== false) {
        application.timeslots.push({
          date: timeslot.date,
          startTime: timeslot.startTime ?? null,
          endTime: timeslot.endTime ?? null,
        })
      }
    }
    byPair.set(key, application)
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
      for (const application of allApplications(storage).filter((item) => item.activityId === activityId)) {
        const applicant = byProfile.get(application.profileId) ?? {
          profileId: application.profileId,
          name: '',
          summary: '',
          availability: [],
        }
        const profile = profileForApplicant(application.profileId)
        applicant.name = profile?.fullName ?? 'Volunteer'
        applicant.summary = profile ? applicantSummary(profile) : ''
        applicant.availability.push(...application.timeslots)
        byProfile.set(application.profileId, applicant)
      }
      return [...byProfile.values()].map((applicant) => ({
        ...applicant,
        availability: applicant.availability.sort(compareAvailability),
      }))
    },
    async listForVolunteer(activityId, profileId) {
      if (!profileId) return []
      const application = allApplications(storage).find(
        (row) => row.activityId === activityId && row.profileId === profileId,
      )
      return (application?.timeslots ?? [])
        .map((timeslot) => ({
          id: `${application.applicationId}:${timeslot.date}:${timeslot.startTime}:${timeslot.endTime}`,
          date: timeslot.date,
          startTime: timeslot.startTime ?? null,
          endTime: timeslot.endTime ?? null,
        }))
        .sort(compareAvailability)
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
      const timeslots = normalizeApplicationTimeslots(dateChoices)
      if (await this.hasApplied(activityId, profileId)) {
        return
      }
      const extra = readExtra(storage)
      extra.push({
        applicationId: `local-${Date.now()}`,
        activityId,
        profileId,
        timeslots: timeslots.map((choice) => ({
            date: choice.date,
            startTime: choice.startTime,
            endTime: choice.endTime,
        })),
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
      return {
        ...profile,
        availability: allApplications(storage)
          .filter(
            (application) =>
              application.activityId === activityId &&
              application.profileId === profileId,
          )
          .flatMap((application) => application.timeslots)
          .sort(compareAvailability),
      }
    },
  }
}
