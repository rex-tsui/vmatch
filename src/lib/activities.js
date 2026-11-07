import { coverSrc } from './activityCovers.js'
import { causeTagLabel, formatActivityListWhen, formatActivityWhenShort } from './activityFormat.js'
import { CAUSES, DISTRICTS } from './vocabulary.js'

const organisation = 'Neighbourhood Collective'
const EXTRA_KEY = 'vmatch.coordinator.activities'

function causeName(id) {
  return CAUSES.find((row) => row.id === id)?.name ?? ''
}

function districtName(id) {
  return DISTRICTS.find((row) => row.id === id)?.name ?? ''
}

function withDisplay(activity) {
  const coverKey = activity.coverKey ?? null
  return {
    ...activity,
    organisation: activity.organisation ?? organisation,
    district: activity.district ?? districtName(activity.districtId),
    cause: activity.cause ?? causeTagLabel(causeName(activity.causeId)),
    when: activity.when ?? formatActivityListWhen(activity),
    whenShort: activity.whenShort ?? formatActivityWhenShort(activity),
    coverKey,
    photo: activity.photo ?? coverSrc(coverKey),
  }
}

const seedActivities = [
  {
    id: 'pantry-packing',
    title: 'Community pantry packing',
    causeId: 4,
    districtId: 6,
    place: 'Neighbourhood Hub, 125 Lai Chi Kok Road',
    startDate: '2026-10-24',
    endDate: '2026-10-24',
    startTime: '09:00',
    endTime: '12:00',
    capacity: 12,
    published: true,
    description:
      'Pack fresh produce and pantry staples for local families. Help sort donations, prepare bags and tidy the hub. No experience needed; a short briefing is provided. Cantonese or English welcome.',
    coverKey: 'pantry',
  },
  {
    id: 'greener-neighbourhood',
    title: 'Grow a greener neighbourhood',
    causeId: 9,
    districtId: 7,
    place: 'Kowloon City community garden',
    startDate: '2026-10-25',
    endDate: '2026-10-25',
    startTime: '09:30',
    endTime: '11:30',
    capacity: 15,
    published: true,
    description: 'Plant and maintain neighbourhood green spaces with local residents.',
    coverKey: 'garden',
  },
  {
    id: 'tea-and-stories',
    title: 'Tea & stories with seniors',
    causeId: 1,
    districtId: 6,
    place: 'Sham Shui Po neighbourhood centre',
    startDate: '2026-10-31',
    endDate: '2026-10-31',
    startTime: '14:00',
    endTime: '16:00',
    capacity: 10,
    published: true,
    description: 'Share tea and conversation with older adults in the community.',
    coverKey: 'seniors',
  },
  {
    id: 'cleaner-coast',
    title: 'A cleaner coast, together',
    causeId: 9,
    districtId: 17,
    place: 'Sai Kung waterfront',
    startDate: '2026-11-01',
    endDate: '2026-11-01',
    startTime: '08:30',
    endTime: '11:00',
    capacity: 20,
    published: true,
    description: 'Join a morning coastal clean-up with neighbours.',
    coverKey: 'coast',
  },
  {
    id: 'little-readers',
    title: 'Little readers, big futures',
    causeId: 5,
    districtId: 7,
    place: 'Kowloon City library room',
    startDate: '2026-11-07',
    endDate: '2026-11-07',
    startTime: '10:00',
    endTime: '12:00',
    capacity: 8,
    published: false,
    description: 'Support children with reading practice on Saturday mornings.',
    coverKey: 'readers',
  },
].map(withDisplay)

export const openActivities = seedActivities.filter((activity) => activity.published)

export const publishedActivities = openActivities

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

export function createLocalActivities(storage = globalThis.localStorage, applications = null) {
  function allRows() {
    return [...seedActivities, ...readExtra(storage).map(withDisplay)]
  }

  async function withApplicantCounts(rows) {
    if (!applications?.countForActivity) {
      return rows.map((row) => ({ ...row, applicants: row.applicants ?? 0 }))
    }
    return Promise.all(
      rows.map(async (row) => ({
        ...row,
        applicants: await applications.countForActivity(row.id),
      })),
    )
  }

  const activityApi = {
    async listCoordinatorPublished() {
      const rows = allRows().filter((activity) => activity.published)
      return withApplicantCounts(rows)
    },
    async listVolunteerPublished() {
      return allRows().filter((activity) => activity.published)
    },
    async getById(id) {
      const row = allRows().find((activity) => activity.id === id) ?? null
      if (!row) return null
      const applicants = applications?.countForActivity
        ? await applications.countForActivity(id)
        : 0
      return { ...row, applicants }
    },
    async getPublishedById(id) {
      const row = allRows().find((activity) => activity.id === id && activity.published) ?? null
      return row ? { ...row, statusName: row.statusName ?? 'open' } : null
    },
    async create(input, session) {
      const id = `local-${Date.now()}`
      const coverKey = input.coverKey ?? null
      const row = withDisplay({
        id,
        title: input.title,
        organisation: session?.organisationName ?? organisation,
        causeId: input.causeId,
        districtId: input.districtId,
        place: input.place,
        startDate: input.startDate,
        endDate: input.endDate,
        startTime: input.startTime,
        endTime: input.endTime,
        capacity: input.capacity,
        published: input.published,
        description: input.description,
        applicants: 0,
        coverKey,
      })
      const extra = readExtra(storage)
      extra.push(row)
      writeExtra(storage, extra)
      return row
    },
  }

  if (!applications) {
    return activityApi
  }

  return {
    ...activityApi,
    listApplicants: (activityId) => applications.listForActivity(activityId),
    listMyApplications: (activityId, profileId) =>
      applications.listForVolunteer(activityId, profileId),
    apply: (activityId, session, dateChoices) => applications.apply(activityId, session, dateChoices),
    hasApplied: (activityId, profileId) => applications.hasApplied(activityId, profileId),
    getApplicantProfile: (activityId, profileId) =>
      applications.getApplicantProfile(activityId, profileId),
  }
}
