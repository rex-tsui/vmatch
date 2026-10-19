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
