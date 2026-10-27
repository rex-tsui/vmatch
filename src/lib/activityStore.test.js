import { describe, expect, it, vi } from 'vitest'
import { createActivityStore } from './activityStore.js'

const activityRow = {
  activity_id: 'activity-uuid',
  created_by: 'coordinator-uuid',
  title: 'Community garden weekend',
  cause_id: 9,
  cause: { name: 'Environment' },
  description: 'Care for the community garden.',
  place: 'Clissold Community Garden',
  district_id: 15,
  district: { name: 'Tai Po' },
  start_date: '2026-10-18',
  end_date: '2026-10-20',
  start_time: '09:00:00',
  end_time: '17:00:00',
  capacity: 12,
  published: true,
}

function mockClient({ data = [activityRow], error = null } = {}) {
  const query = {
    eq: vi.fn().mockReturnThis(),
    order: vi.fn(async () => ({ data, error })),
  }
  const select = vi.fn(() => query)
  const client = {
    from: vi.fn(() => ({ select })),
  }
  return { client, query, select }
}

describe('activity store', () => {
  it('loads a coordinator’s database activities and formats a multi-day range', async () => {
    const { client, query, select } = mockClient()
    const store = createActivityStore({ client })

    expect(await store.listForCoordinator('coordinator-uuid')).toEqual([
      expect.objectContaining({
        id: 'activity-uuid',
        createdBy: 'coordinator-uuid',
        cause: 'Environment',
        district: 'Tai Po',
        dateKey: '2026-10-18',
        endDate: '2026-10-20',
        date: 'Oct 18 – Oct 20 2026',
        time: '9:00 AM – 5:00 PM',
        capacity: 12,
      }),
    ])
    expect(client.from).toHaveBeenCalledWith('activity')
    expect(select).toHaveBeenCalledWith(
      'activity_id, created_by, title, cause_id, description, place, district_id, start_date, end_date, start_time, end_time, capacity, published, cause(name), district(name)',
    )
    expect(query.eq).toHaveBeenCalledWith('created_by', 'coordinator-uuid')
    expect(query.order).toHaveBeenCalledWith('start_date')
  })

  it('keeps the weekday for a single-day activity', async () => {
    const { client } = mockClient({
      data: [{ ...activityRow, start_date: '2026-10-18', end_date: '2026-10-18' }],
    })
    const store = createActivityStore({ client })

    expect((await store.listForCoordinator('coordinator-uuid'))[0].date).toBe(
      'Sunday, Oct 18, 2026',
    )
  })

  it('loads published database activities for volunteers', async () => {
    const { client, query } = mockClient()
    const store = createActivityStore({ client })

    await store.listPublished()

    expect(client.from).toHaveBeenCalledWith('activity')
    expect(query.eq).toHaveBeenCalledWith('published', true)
  })

  it('reports missing Supabase configuration instead of using local activities', async () => {
    const store = createActivityStore({ client: null })

    await expect(store.listForCoordinator('coordinator-uuid')).rejects.toThrow(
      'Activities require a configured Supabase connection.',
    )
  })

  it('surfaces database errors', async () => {
    const { client } = mockClient({ data: null, error: { message: 'permission denied' } })
    const store = createActivityStore({ client })

    await expect(store.listForCoordinator('coordinator-uuid')).rejects.toThrow(
      'Activities could not be loaded: permission denied',
    )
  })
})
