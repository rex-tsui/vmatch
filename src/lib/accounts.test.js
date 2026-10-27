import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalAccounts, SAMPLE_PASSWORD } from './accounts.js'

function memoryStorage() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  }
}

describe('local accounts', () => {
  let accounts

  beforeEach(() => {
    accounts = createLocalAccounts(memoryStorage())
  })

  it('signs in the sample volunteer and coordinator', async () => {
    const volunteer = await accounts.signIn({
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
    })
    expect(volunteer.role).toBe('volunteer')
    expect(volunteer.fullName).toBe('Maya Chan')

    const coordinator = await accounts.signIn({
      email: 'hello@neighbourhood.hk',
      password: SAMPLE_PASSWORD,
    })
    expect(coordinator.role).toBe('coordinator')
    expect(coordinator.organisationName).toBe('Neighbourhood Collective')
    expect(coordinator.contactPerson).toBe('Alex Wong')
  })

  it('creates a volunteer and keeps the session', async () => {
    const session = await accounts.signUp({
      role: 'volunteer',
      fullName: 'Sam Lee',
      organisationName: '',
      contactPerson: '',
      email: 'sam@email.com',
      password: 'secret1',
      confirmPassword: 'secret1',
    })
    expect(session.role).toBe('volunteer')
    expect(session.fullName).toBe('Sam Lee')
    expect(await accounts.getSession()).toMatchObject({ email: 'sam@email.com' })
  })

  it('creates a coordinator organisation from the form', async () => {
    const session = await accounts.signUp({
      role: 'coordinator',
      fullName: '',
      organisationName: 'Harbour Helpers',
      contactPerson: 'Jo Chan',
      email: 'jo@harbour.hk',
      password: 'secret1',
      confirmPassword: 'secret1',
    })
    expect(session.role).toBe('coordinator')
    expect(session.organisationName).toBe('Harbour Helpers')
    expect(session.contactPerson).toBe('Jo Chan')
  })

  it('clears the session on sign out', async () => {
    await accounts.signIn({
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
    })
    await accounts.signOut()
    expect(await accounts.getSession()).toBeNull()
  })

  it('saves a volunteer profile onto the session', async () => {
    await accounts.signIn({
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
    })
    const session = await accounts.updateProfile({
      fullName: 'Maya Lee',
      districtIds: [17, 7],
      causeIds: [9],
      skillIds: [2, 1],
      languageIds: [2],
      weekdayIds: [6],
      timeOfDayIds: [2],
      about: 'I help at the pantry.',
      experience: 'One year.',
    })
    expect(session.fullName).toBe('Maya Lee')
    expect(session.skills).toBe('First aid · Food preparation')
    expect(session.districts).toBe('Sai Kung · Kowloon City')
    expect(session.causeIds).toEqual([9])
    expect(session.memberSince).toBe(2024)
    expect(await accounts.getSession()).toMatchObject({ fullName: 'Maya Lee', days: 'Saturday' })
  })

  it('saves an organization page onto the session', async () => {
    await accounts.signIn({
      email: 'hello@neighbourhood.hk',
      password: SAMPLE_PASSWORD,
    })
    const session = await accounts.updateOrganisation({
      organisationName: 'Harbour Helpers',
      contactPerson: 'Jo Chan',
      yearFounded: '2019',
      organisationCauses: 'Environment',
      community: 'Older adults, Local families',
      district: 'Sai Kung',
      address: '1 Harbour Road',
      phone: '+852 2000 0000',
      contactEmail: 'jo@harbour.hk',
      organisationAbout: 'We plant trees.',
    })
    expect(session.organisationName).toBe('Harbour Helpers')
    expect(session.contactPerson).toBe('Jo Chan')
    expect(session.fullName).toBe('Jo Chan')
    expect(session.yearFounded).toBe('2019')
    expect(session.community).toBe('Older adults · Local families')
    expect(await accounts.getSession()).toMatchObject({ district: 'Sai Kung' })
  })

  it('rejects a year that is not four digits', async () => {
    await accounts.signIn({
      email: 'hello@neighbourhood.hk',
      password: SAMPLE_PASSWORD,
    })
    await expect(
      accounts.updateOrganisation({
        organisationName: 'Harbour Helpers',
        contactPerson: 'Jo Chan',
        yearFounded: '19',
        organisationCauses: '',
        community: '',
        district: '',
        address: '',
        phone: '',
        contactEmail: '',
        organisationAbout: '',
      }),
    ).rejects.toThrow('Enter a four-digit year.')
  })

  it('rejects a password that does not match', async () => {
    await expect(
      accounts.signUp({
        role: 'volunteer',
        fullName: 'Sam Lee',
        organisationName: '',
        contactPerson: '',
        email: 'sam@email.com',
        password: 'secret1',
        confirmPassword: 'secret2',
      }),
    ).rejects.toThrow('Passwords do not match.')
  })
})
