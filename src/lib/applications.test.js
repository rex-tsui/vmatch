import { describe, expect, it, vi } from 'vitest'
import { createLocalAccounts, SAMPLE_PASSWORD } from './accounts.js'
import { createSupabaseApplications } from './applicationsApi.js'

function memoryStorage() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  }
}

const dateChoices = [
  { date: '2026-11-15', startTime: '09:00', endTime: '12:00', joining: true },
  { date: '2026-11-16', startTime: '09:00', endTime: '12:00', joining: false },
]

describe('date-specific applications', () => {
  it('stores one application row per date and counts each volunteer once', async () => {
    const storage = memoryStorage()
    const accounts = createLocalAccounts(storage)
    const session = await accounts.signIn({
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
    })

    await accounts.activities.apply('greener-neighbourhood', session, dateChoices)

    expect(JSON.parse(storage.getItem('vmatch.applications'))).toEqual([
      expect.objectContaining({
        activityId: 'greener-neighbourhood',
        profileId: session.id,
        applicationDate: '2026-11-15',
        startTime: '09:00',
        endTime: '12:00',
        joining: true,
      }),
      expect.objectContaining({
        activityId: 'greener-neighbourhood',
        profileId: session.id,
        applicationDate: '2026-11-16',
        startTime: null,
        endTime: null,
        joining: false,
      }),
    ])
    expect((await accounts.activities.getById('greener-neighbourhood')).applicants).toBe(1)
    expect(await accounts.activities.listApplicants('greener-neighbourhood')).toEqual([
      expect.objectContaining({
        profileId: session.id,
        availability: [
          { date: '2026-11-15', startTime: '09:00', endTime: '12:00', joining: true },
          { date: '2026-11-16', startTime: null, endTime: null, joining: false },
        ],
      }),
    ])
    expect(
      (await accounts.activities.getApplicantProfile('greener-neighbourhood', session.id))
        .availability,
    ).toEqual([
      { date: '2026-11-15', startTime: '09:00', endTime: '12:00', joining: true },
      { date: '2026-11-16', startTime: null, endTime: null, joining: false },
    ])
  })

  it('inserts one Supabase application for each selected date', async () => {
    const query = {
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { profile_role: 'volunteer' }, error: null }),
    }
    const upsert = vi.fn().mockResolvedValue({ error: null })
    const client = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'volunteer-id' } } }) },
      from: vi.fn((table) =>
        table === 'profile'
          ? { select: vi.fn(() => query) }
          : { upsert },
      ),
    }
    const applications = createSupabaseApplications(client)

    await applications.apply('activity-id', null, dateChoices)

    expect(upsert).toHaveBeenCalledWith(
      [
        {
          activity_id: 'activity-id',
          profile_id: 'volunteer-id',
          application_date: '2026-11-15',
          start_time: '09:00',
          end_time: '12:00',
          joining: true,
        },
        {
          activity_id: 'activity-id',
          profile_id: 'volunteer-id',
          application_date: '2026-11-16',
          start_time: null,
          end_time: null,
          joining: false,
        },
      ],
      {
        onConflict: 'activity_id,profile_id,application_date',
        ignoreDuplicates: true,
      },
    )
  })

  it('rejects invalid availability instead of saving it', async () => {
    const storage = memoryStorage()
    const accounts = createLocalAccounts(storage)
    const session = await accounts.signIn({
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
    })

    await expect(
      accounts.activities.apply('greener-neighbourhood', session, [
        { date: '2026-11-15', startTime: '12:00', endTime: '09:00', joining: true },
      ]),
    ).rejects.toThrow('End time must be after start time.')
    expect(storage.getItem('vmatch.applications')).toBeNull()
  })
})
