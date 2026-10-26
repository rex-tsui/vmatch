// Active lookup ids match sprint-3 seed insert order in Supabase.

export const CAUSES = [
  { id: 1, name: 'Older adults' },
  { id: 2, name: 'Children and families' },
  { id: 3, name: 'Youth' },
  { id: 4, name: 'Food security' },
  { id: 5, name: 'Education' },
  { id: 6, name: 'Mental wellbeing' },
  { id: 7, name: 'Disability inclusion' },
  { id: 8, name: 'Ethnic minority inclusion' },
  { id: 9, name: 'Environment' },
  { id: 10, name: 'Health' },
  { id: 11, name: 'Poverty relief' },
  { id: 12, name: 'Carer support' },
]

export const DISTRICTS = [
  { id: 1, name: 'Central and Western' },
  { id: 2, name: 'Wan Chai' },
  { id: 3, name: 'Eastern' },
  { id: 4, name: 'Southern' },
  { id: 5, name: 'Yau Tsim Mong' },
  { id: 6, name: 'Sham Shui Po' },
  { id: 7, name: 'Kowloon City' },
  { id: 8, name: 'Wong Tai Sin' },
  { id: 9, name: 'Kwun Tong' },
  { id: 10, name: 'Kwai Tsing' },
  { id: 11, name: 'Tsuen Wan' },
  { id: 12, name: 'Tuen Mun' },
  { id: 13, name: 'Yuen Long' },
  { id: 14, name: 'North' },
  { id: 15, name: 'Tai Po' },
  { id: 16, name: 'Sha Tin' },
  { id: 17, name: 'Sai Kung' },
  { id: 18, name: 'Islands' },
]

export const SKILLS = [
  { id: 1, name: 'Food preparation' },
  { id: 2, name: 'First aid' },
  { id: 3, name: 'Academic tutoring' },
  { id: 4, name: 'Befriending' },
  { id: 5, name: 'Home visits' },
  { id: 6, name: 'Event support' },
  { id: 7, name: 'Group facilitation' },
  { id: 8, name: 'Administrative support' },
  { id: 9, name: 'Arts and crafts' },
  { id: 10, name: 'Sports and games' },
  { id: 11, name: 'IT support' },
  { id: 12, name: 'Escort and accompaniment' },
  { id: 13, name: 'Gardening' },
  { id: 14, name: 'Translation' },
  { id: 15, name: 'Photography' },
]

export const LANGUAGES = [
  { id: 1, name: 'Cantonese' },
  { id: 2, name: 'English' },
  { id: 3, name: 'Putonghua' },
  { id: 4, name: 'Urdu' },
  { id: 5, name: 'Hindi' },
  { id: 6, name: 'Nepali' },
  { id: 7, name: 'Tagalog' },
  { id: 8, name: 'Bahasa Indonesia' },
]

export const WEEKDAYS = [
  { id: 1, name: 'Monday' },
  { id: 2, name: 'Tuesday' },
  { id: 3, name: 'Wednesday' },
  { id: 4, name: 'Thursday' },
  { id: 5, name: 'Friday' },
  { id: 6, name: 'Saturday' },
  { id: 7, name: 'Sunday' },
]

export const TIMES_OF_DAY = [
  { id: 1, name: 'Morning' },
  { id: 2, name: 'Afternoon' },
  { id: 3, name: 'Evening' },
]

export const PROFILE_VOCABULARY = {
  causes: CAUSES,
  districts: DISTRICTS,
  skills: SKILLS,
  languages: LANGUAGES,
  weekdays: WEEKDAYS,
  timesOfDay: TIMES_OF_DAY,
}

export function idsToDotted(ids, options) {
  const byId = new Map(options.map((option) => [option.id, option.name]))
  return normalizeIdList(ids)
    .map((id) => byId.get(id))
    .filter(Boolean)
    .join(' · ')
}

export function namesToIds(names, options) {
  const wanted = new Set(names.map((name) => name.trim().toLowerCase()).filter(Boolean))
  return options.filter((option) => wanted.has(option.name.toLowerCase())).map((option) => option.id)
}

export function normalizeIdList(ids) {
  return [...new Set((ids ?? []).map((id) => Number(id)).filter((id) => Number.isFinite(id)))]
}
