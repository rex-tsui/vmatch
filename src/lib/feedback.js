import { initialForm, validateFeedback } from './feedbackFields.js'

const STORAGE_KEY = 'vmatch.volunteer-feedback'

function requireRole(session, role) {
  if (!session?.id || session.role !== role) throw new Error(`Sign in as a ${role} to open feedback.`)
}

function payload(form) {
  if (Object.keys(validateFeedback(form)).length) throw new Error('Please complete all required answers.')
  return Object.fromEntries(Object.keys(initialForm).map((key) => [
    key, typeof form[key] === 'string' ? form[key].trim() : form[key],
  ]))
}

export function createLocalFeedback(storage, activities) {
  const read = () => JSON.parse(storage.getItem(STORAGE_KEY) || '[]')
  return {
    mode: 'demo',
    async list(session) {
      if (!session?.id) throw new Error('Sign in to open feedback.')
      if (session.role === 'volunteer') return read().filter((row) => row.profile_id === session.id)
      requireRole(session, 'coordinator')
      const own = await activities.listCoordinatorPublished()
      return read().filter((row) => own.some((activity) => activity.id === row.activity_id && activity.organisation === session.organisationName))
    },
    async eligibleActivities(session) {
      requireRole(session, 'volunteer')
      const rows = await activities.listVolunteerPublished()
      const applied = await Promise.all(rows.map((row) => activities.hasApplied(row.id, session.id)))
      return rows.filter((_, index) => applied[index])
    },
    async save(session, activityId, form, reference = null) {
      requireRole(session, 'volunteer')
      const answers = payload(form)
      const rows = read()
      const previous = reference ? rows.find((row) => row.submission_reference === reference && row.profile_id === session.id) : null
      if (reference && (!previous || previous.activity_id !== activityId)) throw new Error('Saved feedback not found.')
      const activity = await activities.getPublishedById(activityId)
      if (!previous && (!activity || !await activities.hasApplied(activityId, session.id))) throw new Error('Choose an activity you have applied to.')
      if (!reference && rows.some((row) => row.profile_id === session.id && row.activity_id === activityId)) throw new Error('Feedback already exists for this activity. Edit your saved feedback instead.')
      const row = {
        ...answers,
        profile_id: session.id,
        activity_id: activityId,
        activity_title: activity?.title || previous?.activity_title,
        submission_reference: previous?.submission_reference || crypto.randomUUID(),
        submitted_at: previous?.submitted_at || new Date().toISOString(),
      }
      storage.setItem(STORAGE_KEY, JSON.stringify(previous ? rows.map((item) => item.submission_reference === reference ? row : item) : [...rows, row]))
      return row
    },
  }
}

function mapRow(row) {
  return {
    ...initialForm, ...row.answers,
    overall_satisfaction: row.rating,
    improvement_feedback: row.answers?.improvement_feedback ?? row.comment,
    profile_id: row.profile_id,
    activity_id: row.activity_id,
    activity_title: row.activity?.title || 'Activity unavailable',
    submission_reference: row.feedback_id,
    submitted_at: row.created_at,
  }
}

export function createSupabaseFeedback(client) {
  async function userFor(session, role = session?.role) {
    requireRole(session, role)
    const { data, error } = await client.auth.getUser()
    if (error || data?.user?.id !== session.id) throw new Error('Sign in again to open feedback.')
    return data.user
  }
  function check(error, resource = 'Feedback') {
    if (!error) return
    if (error.code === '23505') throw new Error('Feedback already exists for this activity. Edit your saved feedback instead.')
    if (error.code === '42501') throw new Error(`${resource} access was denied by the database. Please ask the project administrator to check permissions.`)
    if (error.code === '42P01' || error.code === 'PGRST205') throw new Error(`${resource} has not been set up in the database yet. Please contact the project administrator.`)
    throw new Error(`${resource} could not be loaded or saved. Please try again.`)
  }
  return {
    mode: 'supabase',
    async list(session) {
      const user = await userFor(session)
      const relation = session.role === 'coordinator' ? 'activity!inner' : 'activity'
      let query = client.from('volunteer_feedback').select(`feedback_id, profile_id, activity_id, rating, answers, comment, created_at, ${relation}(title, organisation_id)`)
      if (session.role === 'volunteer') query = query.eq('profile_id', user.id)
      else {
        requireRole(session, 'coordinator')
        const { data, error } = await client.from('organisation').select('organisation_id').eq('profile_id', user.id).single()
        check(error, 'Organization')
        query = query.eq('activity.organisation_id', data.organisation_id)
      }
      const { data, error } = await query.order('created_at', { ascending: true })
      check(error)
      return (data || []).map(mapRow)
    },
    async eligibleActivities(session) {
      const user = await userFor(session, 'volunteer')
      const { data, error } = await client.from('application').select('activity:activity_id(activity_id, title)').eq('profile_id', user.id)
      check(error, 'Activities')
      return (data || []).filter((row) => row.activity).map((row) => ({ id: row.activity.activity_id, title: row.activity.title }))
    },
    async save(session, activityId, form, reference = null) {
      const user = await userFor(session, 'volunteer')
      const answers = payload(form)
      const changes = { rating: answers.overall_satisfaction, answers, comment: answers.improvement_feedback }
      let query = client.from('volunteer_feedback')
      query = reference
        ? query.update(changes).eq('feedback_id', reference).eq('profile_id', user.id).eq('activity_id', activityId)
        : query.insert({ ...changes, profile_id: user.id, activity_id: activityId })
      const { data, error } = await query.select('feedback_id, profile_id, activity_id, rating, answers, comment, created_at').single()
      check(error)
      return mapRow(data)
    },
  }
}
