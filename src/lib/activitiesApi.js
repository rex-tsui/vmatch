import { coverSrc } from './activityCovers.js'
import { causeTagLabel, formatActivityListWhen } from './activityFormat.js'
import { CAUSES, DISTRICTS } from './vocabulary.js'

function causeName(id) {
  return CAUSES.find((row) => row.id === id)?.name ?? ''
}

function districtName(id) {
  return DISTRICTS.find((row) => row.id === id)?.name ?? ''
}

function mapSupabaseRow(row, organisationName) {
  const activity = {
    id: row.activity_id,
    title: row.title,
    organisation: row.organisation?.organisation_name ?? organisationName ?? '',
    causeId: row.cause_id,
    districtId: row.district_id,
    district: row.district?.name ?? districtName(row.district_id),
    cause: causeTagLabel(row.cause?.name ?? causeName(row.cause_id)),
    place: row.place,
    startDate: row.start_date,
    endDate: row.end_date,
    startTime: row.start_time,
    endTime: row.end_time,
    capacity: row.capacity,
    published: row.published,
    description: row.description,
    statusName: row.status_name ?? null,
    applicants: 0,
    coverKey: row.cover_key ?? null,
    photo: coverSrc(row.cover_key),
  }
  activity.when = formatActivityListWhen(activity)
  return activity
}

const activitySelect =
  'activity_id, title, description, place, start_date, end_date, start_time, end_time, capacity, published, cause_id, district_id, cover_key, cause(name), district(name), organisation(organisation_name)'

export function createSupabaseActivities(client, applications) {
  async function organisationIdForUser(userId) {
    const { data, error } = await client
      .from('organisation')
      .select('organisation_id, organisation_name')
      .eq('profile_id', userId)
      .single()
    if (error || !data) {
      throw new Error('Your organization could not be found.')
    }
    return data
  }

  async function requireUser() {
    const { data } = await client.auth.getUser()
    if (!data.user) {
      throw new Error('Sign in to manage activities.')
    }
    return data.user
  }

  async function requireVolunteer() {
    const user = await requireUser()
    const { data: profile } = await client
      .from('profile')
      .select('profile_role')
      .eq('profile_id', user.id)
      .single()
    if (profile?.profile_role !== 'volunteer') {
      throw new Error('Sign in as a volunteer to view activities.')
    }
    return user
  }

  async function withApplicantCount(activity) {
    if (!applications?.countForActivity) {
      return activity
    }
    const count = await applications.countForActivity(activity.id)
    return { ...activity, applicants: count }
  }

  const activityApi = {
    async listCoordinatorPublished() {
      const user = await requireUser()
      const org = await organisationIdForUser(user.id)
      const { data, error } = await client
        .from('activity')
        .select(activitySelect)
        .eq('organisation_id', org.organisation_id)
        .eq('published', true)
        .order('start_date', { ascending: true })
      if (error) {
        throw new Error('Activities could not be loaded.')
      }
      const rows = (data ?? []).map((row) => mapSupabaseRow(row, org.organisation_name))
      return Promise.all(rows.map((row) => withApplicantCount(row)))
    },
    async listVolunteerPublished() {
      await requireVolunteer()
      const { data, error } = await client
        .from('activity')
        .select(activitySelect)
        .eq('published', true)
        .order('start_date', { ascending: true })
      if (error) {
        throw new Error('Activities could not be loaded.')
      }
      return (data ?? []).map((row) => mapSupabaseRow(row))
    },
    async getById(id) {
      const user = await requireUser()
      const org = await organisationIdForUser(user.id)
      const { data, error } = await client
        .from('activity')
        .select(activitySelect)
        .eq('activity_id', id)
        .eq('organisation_id', org.organisation_id)
        .maybeSingle()
      if (error) {
        throw new Error('Activity could not be loaded.')
      }
      if (!data) return null
      const activity = mapSupabaseRow(data, org.organisation_name)
      return withApplicantCount(activity)
    },
    async getPublishedById(id) {
      await requireVolunteer()
      const { data, error } = await client
        .from('activity')
        .select(activitySelect)
        .eq('activity_id', id)
        .eq('published', true)
        .maybeSingle()
      if (error) {
        throw new Error('Activity could not be loaded.')
      }
      if (!data) return null
      const { data: statusLink, error: statusLinkError } = await client
        .from('activity_statuses')
        .select('status_id')
        .eq('activity_id', id)
        .maybeSingle()
      if (statusLinkError) {
        throw new Error(`Activity status link could not be loaded: ${statusLinkError.message}`)
      }
      if (!statusLink) return mapSupabaseRow(data)

      const { data: status, error: statusError } = await client
        .from('activity_status')
        .select('status_name')
        .eq('status_id', statusLink.status_id)
        .maybeSingle()
      if (statusError) {
        throw new Error(`Activity status could not be loaded: ${statusError.message}`)
      }
      return mapSupabaseRow({ ...data, status_name: status?.status_name })
    },
    async create(input, session) {
      const user = await requireUser()
      const org = await organisationIdForUser(user.id)
      const { data, error } = await client
        .from('activity')
        .insert({
          organisation_id: org.organisation_id,
          created_by: user.id,
          title: input.title,
          description: input.description,
          place: input.place,
          cause_id: input.causeId,
          district_id: input.districtId,
          start_date: input.startDate,
          end_date: input.endDate,
          start_time: input.startTime,
          end_time: input.endTime,
          capacity: input.capacity,
          published: input.published,
          cover_key: input.coverKey,
        })
        .select(activitySelect)
        .single()
      if (error) {
        throw new Error('Activity could not be saved.')
      }
      const activity = mapSupabaseRow(data, org.organisation_name ?? session?.organisationName)
      return withApplicantCount(activity)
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
