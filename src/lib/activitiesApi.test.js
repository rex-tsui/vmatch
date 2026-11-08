import { describe, expect, it, vi } from 'vitest'
import { createSupabaseActivities } from './activitiesApi.js'

function queryResult(result) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    maybeSingle: vi.fn().mockResolvedValue(result),
    single: vi.fn().mockResolvedValue(result),
  }
  return query
}

describe('Supabase activities', () => {
  it('loads the activity status by activity id', async () => {
    const profileQuery = queryResult({
      data: { profile_role: 'volunteer' },
      error: null,
    })
    const activityQuery = queryResult({
      data: {
        activity_id: 'activity-1',
        title: 'Community pantry packing',
        place: 'Neighbourhood Hub',
        start_date: '2026-10-24',
        end_date: '2026-10-24',
        start_time: '09:00',
        end_time: '12:00',
        capacity: 12,
        published: true,
        description: '',
      },
      error: null,
    })
    const statusLinkQuery = queryResult({
      data: { status_id: 2 },
      error: null,
    })
    const statusQuery = queryResult({
      data: { status_name: 'registration_closed' },
      error: null,
    })
    const queries = {
      profile: profileQuery,
      activity: activityQuery,
      activity_statuses: statusLinkQuery,
      activity_status: statusQuery,
    }
    const client = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'volunteer-1' } } }) },
      from: vi.fn((table) => queries[table]),
    }

    const activity = await createSupabaseActivities(client).getPublishedById('activity-1')

    expect(activity.statusName).toBe('registration_closed')
    expect(client.from).toHaveBeenCalledWith('activity_statuses')
    expect(statusLinkQuery.select).toHaveBeenCalledWith('status_id')
    expect(statusLinkQuery.eq).toHaveBeenCalledWith('activity_id', 'activity-1')
    expect(client.from).toHaveBeenCalledWith('activity_status')
    expect(statusQuery.select).toHaveBeenCalledWith('status_name')
    expect(statusQuery.eq).toHaveBeenCalledWith('status_id', 2)
  })
})
