import { createSupabaseClient } from './supabase.js'

const ACTIVITY_COLUMNS =
  'activity_id, created_by, title, cause_id, description, place, district_id, start_date, end_date, start_time, end_time, capacity, published, cause(name), district(name)'

function formatTimeRange(start, end) {
  const format = (value) => {
    const [hours, minutes] = value.slice(0, 5).split(':').map(Number)
    const suffix = hours < 12 ? 'AM' : 'PM'
    return {
      time: `${hours % 12 || 12}:${String(minutes).padStart(2, '0')}`,
      suffix,
    }
  }
  const startTime = format(start)
  const endTime = format(end)
  const startLabel =
    startTime.suffix === endTime.suffix ? startTime.time : `${startTime.time} ${startTime.suffix}`
  return `${startLabel} – ${endTime.time} ${endTime.suffix}`
}

function formatDateRange(start, end) {
  const format = (date, options) =>
    new Intl.DateTimeFormat('en', options).format(new Date(`${date}T12:00:00`))

  if (start === end) {
    return format(start, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
  }

  const startYear = start.slice(0, 4)
  const endYear = end.slice(0, 4)
  const startText = format(start, { day: 'numeric', month: 'short' })
  const endText = format(end, { day: 'numeric', month: 'short' })
  return startYear === endYear
    ? `${startText} – ${endText} ${endYear}`
    : `${startText} ${startYear} – ${endText} ${endYear}`
}

function fromRow(row) {
  if (
    typeof row.activity_id !== 'string' ||
    typeof row.created_by !== 'string' ||
    typeof row.title !== 'string' ||
    typeof row.place !== 'string' ||
    typeof row.start_date !== 'string' ||
    typeof row.end_date !== 'string' ||
    typeof row.capacity !== 'number'
  ) {
    throw new Error('Activities could not be loaded: a record has an invalid format.')
  }
  const startDate = new Date(`${row.start_date}T12:00:00`)
  return {
    id: row.activity_id,
    createdBy: row.created_by,
    title: row.title,
    cause: row.cause?.name ?? '',
    description: row.description ?? '',
    place: row.place,
    district: row.district?.name ?? '',
    dateKey: row.start_date,
    endDate: row.end_date,
    day: String(startDate.getDate()),
    month: new Intl.DateTimeFormat('en', { month: 'short' }).format(startDate).toUpperCase(),
    date: formatDateRange(row.start_date, row.end_date),
    time:
      row.start_time && row.end_time
        ? formatTimeRange(row.start_time, row.end_time)
        : 'Time not set',
    startTime: row.start_time?.slice(0, 5) ?? '',
    endTime: row.end_time?.slice(0, 5) ?? '',
    spotsFilled: 0,
    capacity: row.capacity,
    published: row.published,
  }
}

export function createActivityStore({ client = createSupabaseClient() } = {}) {
  async function load(query, errorMessage) {
    if (!client) {
      throw new Error('Activities require a configured Supabase connection.')
    }
    const { data, error } = await query
    if (error) {
      throw new Error(`${errorMessage}: ${error.message}`)
    }
    if (!Array.isArray(data)) {
      throw new Error(`${errorMessage}: the response was invalid.`)
    }
    return data.map(fromRow)
  }

  return {
    listForCoordinator(coordinatorId) {
      if (!coordinatorId) {
        throw new Error('Sign in as a coordinator to view activities.')
      }
      if (!client) {
        return load(null, 'Activities could not be loaded')
      }
      return load(
        client
          .from('activity')
          .select(ACTIVITY_COLUMNS)
          .eq('created_by', coordinatorId)
          .order('start_date'),
        'Activities could not be loaded',
      )
    },
    listPublished() {
      if (!client) {
        return load(null, 'Published activities could not be loaded')
      }
      return load(
        client.from('activity').select(ACTIVITY_COLUMNS).eq('published', true).order('start_date'),
        'Published activities could not be loaded',
      )
    },
  }
}
