const ACCOUNTS_KEY = 'vmatch.accounts'
const SESSION_KEY = 'vmatch.session'

export const SAMPLE_PASSWORD = 'goodtogether'

export const profileDetails = {
  membership: 'Making good happen since 2024',
  districts: 'Sham Shui Po · Kowloon City',
  about:
    'I love bringing people together over food and helping our neighbourhood thrive.',
  causes: ['Food security', 'Environment'],
  skills: 'Food preparation · Cantonese · English',
  availability: 'Saturday & Sunday mornings',
  experience:
    'Two years supporting community food drives and monthly neighbourhood clean-ups.',
}

export const organisationDetails = {
  tagline: 'Community-led · Since 2018',
  about:
    'We connect neighbours through food, greener spaces and everyday acts of care across Hong Kong.',
  causes:
    'Food security & environment. Supporting local families and older adults.',
  district: 'Sham Shui Po',
  address: '125 Lai Chi Kok Road, Hong Kong',
  contactRole: 'Volunteer coordinator',
  phone: '+852 2788 1024',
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
    },
    {
      id: 'coordinator-neighbourhood',
      email: 'hello@neighbourhood.hk',
      password: SAMPLE_PASSWORD,
      role: 'coordinator',
      fullName: 'Alex Wong',
      organisationName: 'Neighbourhood Collective',
      contactPerson: 'Alex Wong',
    },
  ]
}

export function homePath(role) {
  return role === 'coordinator' ? '/organisation' : '/volunteer/profile'
}

export function timetablePath(role) {
  return role === 'coordinator' ? '/organisation/timetable' : '/volunteer/timetable'
}

export function activitiesPath(role) {
  return role === 'coordinator' ? '/organisation/activities' : '/volunteer/activities'
}

export function signInPath(role) {
  return role === 'coordinator' ? '/coordinator/sign-in' : '/volunteer/sign-in'
}

export function signUpPath(role) {
  return role === 'coordinator' ? '/coordinator/sign-up' : '/volunteer/sign-up'
}

function toSession(account) {
  return {
    id: account.id,
    email: account.email,
    role: account.role,
    fullName: account.fullName,
    organisationName: account.organisationName,
    contactPerson: account.contactPerson,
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

  return {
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
        id: crypto.randomUUID(),
        email,
        password: input.password,
        role: input.role,
        fullName: input.role === 'volunteer' ? input.fullName.trim() : input.contactPerson.trim(),
        organisationName: input.role === 'coordinator' ? input.organisationName.trim() : '',
        contactPerson: input.role === 'coordinator' ? input.contactPerson.trim() : '',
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
  }
}
