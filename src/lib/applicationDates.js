export function normalizeApplicationDates(dateChoices) {
  if (!Array.isArray(dateChoices) || dateChoices.length === 0) {
    throw new Error('Select at least one activity date.')
  }

  const seenDates = new Set()
  const normalized = dateChoices.map((choice) => {
    if (
      !choice ||
      typeof choice.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(choice.date) ||
      seenDates.has(choice.date)
    ) {
      throw new Error('Choose a valid date for each activity date.')
    }
    seenDates.add(choice.date)

    if (typeof choice.joining !== 'boolean') {
      throw new Error('Choose whether you are joining each date.')
    }
    if (!choice.joining) {
      return { date: choice.date, startTime: null, endTime: null, joining: false }
    }

    const { startTime, endTime } = choice
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) {
      throw new Error('Choose a start and end time for each date you are joining.')
    }
    if (endTime <= startTime) {
      throw new Error('End time must be after start time.')
    }
    return { date: choice.date, startTime, endTime, joining: true }
  })

  if (!normalized.some((choice) => choice.joining)) {
    throw new Error('Choose at least one date to join.')
  }
  return normalized
}
