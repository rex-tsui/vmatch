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
  { date: '2026-11-16', startTime: '13:00', endTime: '16:00', joining: true },
]

describe('application timeslots', () => {
  it('treats previously stored per-date local applications as one application', async () => {
    const storage = memoryStorage()
    storage.setItem(
      'vmatch.applications',
      JSON.stringify([
        {
          applicationId: 'legacy-1',
          activityId: 'greener-neighbourhood',
          profileId: 'volunteer-maya',
          applicationDate: '2026-11-15',
          startTime: '09:00',
          endTime: '12:00',
          joining: true,
        },
        {
          applicationId: 'legacy-2',
          activityId: 'greener-neighbourhood',
          profileId: 'volunteer-maya',
          applicationDate: '2026-11-16',
          startTime: '13:00',
          endTime: '16:00',
          joining: true,
        },
      ]),
    )
    const accounts = createLocalAccounts(storage)
    const session = await accounts.signIn({
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
    })

    expect(await accounts.activities.hasApplied('greener-neighbourhood', session.id)).toBe(true)
    expect(await accounts.activities.listMyApplications('greener-neighbourhood', session.id)).toHaveLength(2)
    await accounts.activities.apply('greener-neighbourhood', session, dateChoices)
    expect(JSON.parse(storage.getItem('vmatch.applications'))).toHaveLength(2)
  })

  it('stores one application with multiple timeslots and counts each volunteer once', async () => {
    const storage = memoryStorage()
    const accounts = createLocalAccounts(storage)
    const session = await accounts.signIn({
      email: 'maya.chan@email.com',
      password: SAMPLE_PASSWORD,
    })

    await accounts.activities.apply('greener-neighbourhood', session, dateChoices)
    await accounts.activities.apply('greener-neighbourhood', session, dateChoices)

    expect(JSON.parse(storage.getItem('vmatch.applications'))).toEqual([
      expect.objectContaining({
        activityId: 'greener-neighbourhood',
        profileId: session.id,
        timeslots: [
          { date: '2026-11-15', startTime: '09:00', endTime: '12:00' },
          { date: '2026-11-16', startTime: '13:00', endTime: '16:00' },
        ],
      }),
    ])
    expect((await accounts.activities.getById('greener-neighbourhood')).applicants).toBe(1)
    expect(await accounts.activities.listApplicants('greener-neighbourhood')).toEqual([
      expect.objectContaining({
        profileId: session.id,
        availability: [
          { date: '2026-11-15', startTime: '09:00', endTime: '12:00' },
          { date: '2026-11-16', startTime: '13:00', endTime: '16:00' },
        ],
      }),
    ])
    expect(
      (await accounts.activities.getApplicantProfile('greener-neighbourhood', session.id))
        .availability,
    ).toEqual([
      { date: '2026-11-15', startTime: '09:00', endTime: '12:00' },
      { date: '2026-11-16', startTime: '13:00', endTime: '16:00' },
    ])
    expect(await accounts.activities.listMyApplications('greener-neighbourhood', session.id)).toEqual([
      expect.objectContaining({
        date: '2026-11-15',
        startTime: '09:00',
        endTime: '12:00',
      }),
      expect.objectContaining({
        date: '2026-11-16',
        startTime: '13:00',
        endTime: '16:00',
      }),
    ])
  })

  it('submits an application and its selected timeslots atomically through Supabase RPC', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: 'application-1', error: null })
    const client = {
      rpc,
    }
    const applications = createSupabaseApplications(client)

    await applications.apply('activity-id', { id: 'volunteer-id' }, [
      ...dateChoices,
      { date: '2026-11-17', startTime: '09:00', endTime: '12:00', joining: false },
    ])

    expect(rpc).toHaveBeenCalledWith('submit_activity_application', {
      p_activity_id: 'activity-id',
      p_preferred_timeslots: [
        {
          preferred_start_time: '2026-11-15T09:00:00.000Z',
          preferred_end_time: '2026-11-15T12:00:00.000Z',
        },
        {
          preferred_start_time: '2026-11-16T13:00:00.000Z',
          preferred_end_time: '2026-11-16T16:00:00.000Z',
        },
      ],
    })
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

  it('rejects a second Supabase application for the same activity', async () => {
    const rpc = vi.fn().mockResolvedValue({
      error: { code: '23505', message: 'duplicate key value violates unique constraint' },
    })
    const client = {
      rpc,
    }

    await expect(
      createSupabaseApplications(client).apply('activity-id', { id: 'volunteer-id' }, dateChoices),
    ).rejects.toThrow('You have already applied to this activity.')
  })

  it('surfaces other Supabase errors when an application cannot be saved', async () => {
    const rpc = vi.fn().mockResolvedValue({
      error: { code: '42501', message: 'permission denied' },
    })
    const client = {
      rpc,
    }

    await expect(
      createSupabaseApplications(client).apply('activity-id', { id: 'volunteer-id' }, dateChoices),
    ).rejects.toThrow('Application could not be saved: permission denied')
  })

  it('does not make separate table writes when the atomic RPC fails', async () => {
    const rpc = vi.fn().mockResolvedValue({
      error: { code: '42501', message: 'permission denied' },
    })
    const client = {
      rpc,
      from: vi.fn(),
    }

    await expect(
      createSupabaseApplications(client).apply('activity-id', { id: 'volunteer-id' }, dateChoices),
    ).rejects.toThrow('Application could not be saved: permission denied')
    expect(client.from).not.toHaveBeenCalled()
  })

  it('loads the signed-in volunteer application cards for an activity', async () => {
    const query = {
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          application_id: 'application-1',
          application_preferred_timeslot: [
            {
              timeslot_id: 'timeslot-1',
              preferred_start_time: '2026-11-15T09:00:00.000Z',
              preferred_end_time: '2026-11-15T12:00:00.000Z',
            },
            {
              timeslot_id: 'timeslot-2',
              preferred_start_time: '2026-11-16T13:00:00.000Z',
              preferred_end_time: '2026-11-16T16:00:00.000Z',
            },
          ],
        },
        error: null,
      }),
    }
    const client = {
      from: vi.fn(() => ({
        select: vi.fn(() => query),
      })),
    }

    await expect(
      createSupabaseApplications(client).listForVolunteer('activity-id', 'volunteer-id'),
    ).resolves.toEqual([
      {
        id: 'timeslot-1',
        date: '2026-11-15',
        startTime: '09:00',
        endTime: '12:00',
      },
      {
        id: 'timeslot-2',
        date: '2026-11-16',
        startTime: '13:00',
        endTime: '16:00',
      },
    ])
    expect(query.eq).toHaveBeenNthCalledWith(1, 'activity_id', 'activity-id')
    expect(query.eq).toHaveBeenNthCalledWith(2, 'profile_id', 'volunteer-id')
  })
})
