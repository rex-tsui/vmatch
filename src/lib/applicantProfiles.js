/** Local-only volunteer profiles for seeded applicants who are not sign-in accounts. */
export const LOCAL_APPLICANT_PROFILES = {
  'applicant-daniel': {
    profileId: 'applicant-daniel',
    fullName: 'Daniel Lee',
    about: 'I enjoy meeting neighbours at weekend events and lending a hand where it counts.',
    experience: 'Helped run community events and food drives for the past year.',
    districts: 'Sham Shui Po · Kowloon City',
    causes: 'Food security · Community',
    skills: 'Community events',
    languages: 'Cantonese · English',
    days: 'Saturday · Sunday',
    timeOfDay: 'Morning',
  },
  'applicant-priya': {
    profileId: 'applicant-priya',
    fullName: 'Priya Shah',
    about: 'Passionate about food access and welcoming spaces for families.',
    experience: 'Volunteered with school reading programmes and neighbourhood food drives.',
    districts: 'Kowloon City',
    causes: 'Food security · Education',
    skills: 'Food drives',
    languages: 'English · Hindi',
    days: 'Saturday',
    timeOfDay: 'Morning · Afternoon',
  },
}

export function applicantSummary(profile) {
  const skills = profile.skills?.trim()
  const languages = profile.languages?.trim()
  if (skills && languages) return `${skills} · ${languages}`
  return skills || languages || ''
}
