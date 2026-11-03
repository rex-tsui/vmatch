import { createLocalFeedback } from './feedback.js'
import { createLocalActivities } from './activities.js'
import { createLocalApplications } from './applications.js'
import {
  CAUSES,
  DISTRICTS,
  idsToDotted,
  LANGUAGES,
  namesToIds,
  normalizeIdList,
  SKILLS,
  TIMES_OF_DAY,
  WEEKDAYS,
} from './vocabulary.js'

const ACCOUNTS_KEY = 'vmatch.accounts'
const SESSION_KEY = 'vmatch.session'

export const SAMPLE_PASSWORD = 'goodtogether'

const volunteerProfile = {
  memberSince: 2024,
  districts: 'Sham Shui Po · Kowloon City',
  causes: 'Food security · Environment',
  skills: 'Food preparation',
  languages: 'Cantonese · English',
  days: 'Saturday · Sunday',
  timeOfDay: 'Morning',
  about: 'I love bringing people together over food and helping our neighbourhood thrive.',
  experience: 'Two years supporting community food drives and monthly neighbourhood clean-ups.',
}

const organisationProfile = {
  yearFounded: '2018',
  organisationCauses: 'Food security · Environment',
  community: 'Local families · Older adults',
  district: 'Sham Shui Po',
  address: '125 Lai Chi Kok Road, Hong Kong',
  phone: '+852 2788 1024',
  contactEmail: 'hello@neighbourhood.hk',
  organisationAbout:
    'We connect neighbours through food, greener spaces and everyday acts of care across Hong Kong.',
}

function blankProfileLinks() {
  return {
    causeIds: [],
    districtIds: [],
    skillIds: [],
    languageIds: [],
    weekdayIds: [],
    timeOfDayIds: [],
    districts: '',
    causes: '',
    skills: '',
    languages: '',
    days: '',
    timeOfDay: '',
    about: '',
    experience: '',
  }
}

function blankPage(role) {
  return {
    memberSince: role === 'volunteer' ? new Date().getFullYear() : null,
    ...blankProfileLinks(),
    yearFounded: '',
    organisationCauses: '',
    community: '',
    district: '',
    address: '',
    phone: '',
    contactEmail: '',
    organisationAbout: '',
  }
}

export function listItems(value) {
  return String(value ?? '')
    .split(/[·,]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function commaList(value) {
  return listItems(value).join(', ')
}

export function dottedList(value) {
  return listItems(value).join(' · ')
}

function hydrate(account) {
  const page = {
    ...blankPage(account.role),
    ...account,
  }
  if (account.role === 'volunteer') {
    page.causeIds = page.causeIds?.length
      ? normalizeIdList(page.causeIds)
      : namesToIds(listItems(page.causes), CAUSES)
    page.districtIds = page.districtIds?.length
      ? normalizeIdList(page.districtIds)
      : namesToIds(listItems(page.districts), DISTRICTS)
    page.skillIds = page.skillIds?.length
      ? normalizeIdList(page.skillIds)
      : namesToIds(listItems(page.skills), SKILLS)
    page.languageIds = page.languageIds?.length
      ? normalizeIdList(page.languageIds)
      : namesToIds(listItems(page.languages), LANGUAGES)
    page.weekdayIds = page.weekdayIds?.length
      ? normalizeIdList(page.weekdayIds)
      : namesToIds(listItems(page.days), WEEKDAYS)
    page.timeOfDayIds = page.timeOfDayIds?.length
      ? normalizeIdList(page.timeOfDayIds)
      : namesToIds(listItems(page.timeOfDay), TIMES_OF_DAY)
    page.causes = idsToDotted(page.causeIds, CAUSES)
    page.districts = idsToDotted(page.districtIds, DISTRICTS)
    page.skills = idsToDotted(page.skillIds, SKILLS)
    page.languages = idsToDotted(page.languageIds, LANGUAGES)
    page.days = idsToDotted(page.weekdayIds, WEEKDAYS)
    page.timeOfDay = idsToDotted(page.timeOfDayIds, TIMES_OF_DAY)
  }
  return page
}

export function seedAccounts() {
  return [
    {
      id: 'volunteer-maya',
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
      role: 'volunteer',
      fullName: 'Maya Chan',
      organisationName: '',
      contactPerson: '',
      ...volunteerProfile,
    },
    {
      id: 'coordinator-neighbourhood',
      email: 'hello@neighbourhood.hk',
      password: SAMPLE_PASSWORD,
      role: 'coordinator',
      fullName: 'Alex Wong',
      organisationName: 'Neighbourhood Collective',
      contactPerson: 'Alex Wong',
      ...organisationProfile,
    },
  ]
}

export function homePath(role) {
  return role === 'coordinator' ? '/organisation' : '/volunteer/profile'
}

export function editPath(role) {
  return role === 'coordinator' ? '/organisation/edit' : '/volunteer/profile/edit'
}

export function timetablePath(role) {
  return role === 'coordinator' ? '/organisation/timetable' : '/volunteer/timetable'
}

export function activitiesPath(role) {
  return role === 'coordinator' ? '/organisation/activities' : '/volunteer/activities'
}

export function signInPath() {
  return '/sign-in'
}

export function signUpPath(role) {
  return role === 'coordinator' ? '/coordinator/sign-up' : '/volunteer/sign-up'
}

function toSession(account) {
  const page = hydrate(account)
  return {
    id: page.id,
    email: page.email,
    role: page.role,
    fullName: page.fullName,
    organisationName: page.organisationName,
    contactPerson: page.contactPerson,
    memberSince: page.memberSince,
    causeIds: page.causeIds ?? [],
    districtIds: page.districtIds ?? [],
    skillIds: page.skillIds ?? [],
    languageIds: page.languageIds ?? [],
    weekdayIds: page.weekdayIds ?? [],
    timeOfDayIds: page.timeOfDayIds ?? [],
    districts: page.districts,
    causes: page.causes,
    skills: page.skills,
    languages: page.languages,
    days: page.days,
    timeOfDay: page.timeOfDay,
    about: page.about,
    experience: page.experience,
    yearFounded: page.yearFounded,
    organisationCauses: page.organisationCauses,
    community: page.community,
    district: page.district,
    address: page.address,
    phone: page.phone,
    contactEmail: page.contactEmail,
    organisationAbout: page.organisationAbout,
  }
}

export function validateProfileUpdate(input) {
  const fullName = input.fullName.trim()
  if (!fullName) {
    throw new Error('Enter your full name.')
  }
  const causeIds = normalizeIdList(input.causeIds)
  const districtIds = normalizeIdList(input.districtIds)
  const skillIds = normalizeIdList(input.skillIds)
  const languageIds = normalizeIdList(input.languageIds)
  const weekdayIds = normalizeIdList(input.weekdayIds)
  const timeOfDayIds = normalizeIdList(input.timeOfDayIds)
  return {
    fullName,
    causeIds,
    districtIds,
    skillIds,
    languageIds,
    weekdayIds,
    timeOfDayIds,
    districts: idsToDotted(districtIds, DISTRICTS),
    causes: idsToDotted(causeIds, CAUSES),
    skills: idsToDotted(skillIds, SKILLS),
    languages: idsToDotted(languageIds, LANGUAGES),
    days: idsToDotted(weekdayIds, WEEKDAYS),
    timeOfDay: idsToDotted(timeOfDayIds, TIMES_OF_DAY),
    about: input.about.trim(),
    experience: input.experience.trim(),
  }
}

export function validateOrganisationUpdate(input) {
  const organisationName = input.organisationName.trim()
  const contactPerson = input.contactPerson.trim()
  const yearFounded = input.yearFounded.trim()
  const contactEmail = input.contactEmail.trim()
  if (!organisationName) {
    throw new Error('Enter the organization name.')
  }
  if (!contactPerson) {
    throw new Error('Enter the contact person.')
  }
  if (yearFounded && !/^\d{4}$/.test(yearFounded)) {
    throw new Error('Enter a four-digit year.')
  }
  if (contactEmail && !contactEmail.includes('@')) {
    throw new Error('Enter a valid email.')
  }
  return {
    organisationName,
    contactPerson,
    fullName: contactPerson,
    yearFounded,
    organisationCauses: dottedList(input.organisationCauses),
    community: dottedList(input.community),
    district: input.district.trim(),
    address: input.address.trim(),
    phone: input.phone.trim(),
    contactEmail,
    organisationAbout: input.organisationAbout.trim(),
  }
}

export function validateSignUp(input) {
  const email = input.email.trim()
  const password = input.password
  if (!email || !password) {
    throw new Error('Enter your email and password.')
  }
  if (!email.includes('@')) {
    throw new Error('Enter a valid email.')
  }
  if (password.length < 6) {
    throw new Error('Use a password of at least 6 characters.')
  }
  if (password !== input.confirmPassword) {
    throw new Error('Passwords do not match.')
  }
  if (input.role === 'volunteer' && !input.fullName.trim()) {
    throw new Error('Enter your full name.')
  }
  if (input.role === 'coordinator') {
    if (!input.organisationName.trim()) {
      throw new Error('Enter the organization name.')
    }
    if (!input.contactPerson.trim()) {
      throw new Error('Enter the contact person.')
    }
  }
  return email
}

export function createLocalAccounts(storage) {
  const readAccounts = () => {
    const raw = storage.getItem(ACCOUNTS_KEY)
    if (!raw) {
      const seeded = seedAccounts()
      storage.setItem(ACCOUNTS_KEY, JSON.stringify(seeded))
      return seeded
    }
    return JSON.parse(raw)
  }

  let accounts = readAccounts()
  let sessionId = storage.getItem(SESSION_KEY)

  const persist = () => {
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  }

  const feedbackActivities = createLocalActivities(storage, createLocalApplications(storage, () => null))
  return {
    feedback: createLocalFeedback(storage, feedbackActivities),
    async getSession() {
      const account = accounts.find((item) => item.id === sessionId)
      return account ? toSession(account) : null
    },
    async signIn({ email, password }) {
      const account = accounts.find(
        (item) => item.email.toLowerCase() === email.trim().toLowerCase() && item.password === password,
      )
      if (!account) {
        throw new Error('Email or password is incorrect.')
      }
      sessionId = account.id
      storage.setItem(SESSION_KEY, sessionId)
      return toSession(account)
    },
    async signUp(input) {
      const email = validateSignUp(input)
      if (accounts.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
        throw new Error('An account with this email already exists.')
      }
      const account = {
        ...blankPage(input.role),
        id: crypto.randomUUID(),
        email,
        password: input.password,
        role: input.role,
        fullName: input.role === 'volunteer' ? input.fullName.trim() : input.contactPerson.trim(),
        organisationName: input.role === 'coordinator' ? input.organisationName.trim() : '',
        contactPerson: input.role === 'coordinator' ? input.contactPerson.trim() : '',
        contactEmail: input.role === 'coordinator' ? email : '',
      }
      accounts = [...accounts, account]
      persist()
      sessionId = account.id
      storage.setItem(SESSION_KEY, sessionId)
      return toSession(account)
    },
    async signOut() {
      sessionId = null
      storage.removeItem(SESSION_KEY)
    },
    async updateProfile(input) {
      const account = accounts.find((item) => item.id === sessionId)
      if (!account || account.role !== 'volunteer') {
        throw new Error('You can update only your own page.')
      }
      Object.assign(account, validateProfileUpdate(input))
      persist()
      return toSession(account)
    },
    async updateOrganisation(input) {
      const account = accounts.find((item) => item.id === sessionId)
      if (!account || account.role !== 'coordinator') {
        throw new Error('You can update only your own page.')
      }
      Object.assign(account, validateOrganisationUpdate(input))
      persist()
      return toSession(account)
    },
    activities: (() => {
      const resolveVolunteerProfile = (profileId) => {
        const account = accounts.find((item) => item.id === profileId && item.role === 'volunteer')
        return account ? toSession(account) : null
      }
      const applications = createLocalApplications(storage, resolveVolunteerProfile)
      return createLocalActivities(storage, applications)
    })(),
  }
}
