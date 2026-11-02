export const EMPTY_ACTIVITY_FILTERS = {
  keywords: '',
  organisation: '',
  district: '',
  cause: '',
  place: '',
  dateFrom: '',
  dateTo: '',
  minimumVolunteers: '',
}

function includes(value, query) {
  return String(value ?? '')
    .toLocaleLowerCase()
    .includes(query.trim().toLocaleLowerCase())
}

export function filterActivities(activities, filters) {
  const keywords = filters.keywords.trim()
  const place = filters.place.trim()
  const minimumVolunteers = Number(filters.minimumVolunteers)

  return activities.filter((activity) => {
    if (keywords && !includes(activity.title, keywords)) return false
    if (filters.organisation && activity.organisation !== filters.organisation) return false
    if (filters.district && activity.district !== filters.district) return false
    if (filters.cause && activity.cause !== filters.cause) return false
    if (place && !includes(activity.place, place)) return false
    if (filters.dateFrom && activity.endDate < filters.dateFrom) return false
    if (filters.dateTo && activity.startDate > filters.dateTo) return false
    if (
      filters.minimumVolunteers &&
      (!Number.isFinite(minimumVolunteers) || activity.capacity < minimumVolunteers)
    ) {
      return false
    }
    return true
  })
}
