import { format, parseISO } from 'date-fns'

export function formatTimeValue(value) {
  if (!value) return ''
  const raw = String(value).trim()
  const match = raw.match(/^(\d{1,2}):(\d{2})/)
  if (!match) return raw
  const hours = match[1].padStart(2, '0')
  return `${hours}:${match[2]}`
}

export function formatActivityDate(startDate) {
  if (!startDate) return ''
  const date = typeof startDate === 'string' ? parseISO(startDate.slice(0, 10)) : startDate
  return format(date, 'EEE, d MMM yyyy')
}

function shortDate(value) {
  if (!value) return ''
  return format(parseISO(String(value).slice(0, 10)), 'EEE, d MMM')
}

export function formatActivityCardDate(activity) {
  const startLabel = shortDate(activity.startDate)
  const endLabel = shortDate(activity.endDate || activity.startDate)
  const sameDay =
    !activity.endDate ||
    String(activity.endDate).slice(0, 10) === String(activity.startDate ?? '').slice(0, 10)
  if (!startLabel) return ''
  if (sameDay || startLabel === endLabel) return startLabel
  return `${startLabel} – ${endLabel}`
}

export function formatActivityCardTime(activity) {
  const start = formatTimeValue(activity.startTime)
  const end = formatTimeValue(activity.endTime)
  if (start && end) return `${start}–${end}`
  return start || end || ''
}

export function formatActivityCardSchedule(activity) {
  const datePart = formatActivityCardDate(activity)
  const timePart = formatActivityCardTime(activity)
  if (datePart && timePart) return `${datePart} · ${timePart}`
  return datePart || timePart || activity.when || ''
}

export function formatActivityWhenShort(activity) {
  return formatActivityCardSchedule(activity)
}

export function formatActivityListWhen(activity) {
  const date = formatActivityDate(activity.startDate)
  const start = formatTimeValue(activity.startTime)
  const end = formatTimeValue(activity.endTime)
  if (!date) return activity.when ?? ''
  if (!start && !end) return date
  if (start && end) return `${date}\nStart ${start} · End ${end}`
  return date
}

export function formatActivityTimeRange(activity) {
  const start = formatTimeValue(activity.startTime)
  const end = formatTimeValue(activity.endTime)
  if (start && end) return `${start} - ${end}`
  return activity.when?.match(/\d{2}:\d{2}.+\d{2}:\d{2}/)?.[0]?.replace('–', ' - ') ?? ''
}

export function causeTagLabel(causeName) {
  return String(causeName ?? '')
    .trim()
    .toUpperCase()
}

export function toDateInputValue(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

export function toTimeInputValue(value) {
  return formatTimeValue(value)
}

export function parseActivityInput(input) {
  const title = input.title.trim()
  if (!title) throw new Error('Enter an activity title.')
  const place = input.place.trim()
  if (!place) throw new Error('Enter a venue or address.')
  const capacity = Number(input.capacity)
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new Error('Enter the number of volunteers required.')
  }
  const startDate = input.startDate
  const endDate = input.endDate || startDate
  if (!startDate) throw new Error('Enter a start date.')
  if (!endDate) throw new Error('Enter an end date.')
  if (endDate < startDate) throw new Error('End date cannot be before the start date.')

  const causeId = input.causeId ? Number(input.causeId) : null
  const districtId = input.districtId ? Number(input.districtId) : null

  const coverKeyRaw = input.coverKey
  const coverKey =
    coverKeyRaw === null || coverKeyRaw === undefined || coverKeyRaw === ''
      ? null
      : String(coverKeyRaw).trim() || null

  return {
    title,
    description: input.description.trim(),
    place,
    causeId,
    districtId,
    startDate,
    endDate,
    startTime: input.startTime || null,
    endTime: input.endTime || null,
    capacity,
    published: Boolean(input.published),
    coverKey,
  }
}
