import { describe, expect, it, vi } from 'vitest'
import { createShiftAssignmentStore } from './shiftAssignments.js'

function memoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  }
}

describe('shift assignment store', () => {
  it('keeps browser-stored assignments separated by coordinator', async () => {
    const storage = memoryStorage()
    const store = createShiftAssignmentStore({ client: null, storage })
    await store.add('coordinator-a', {
      activityId: 'garden-18',
      volunteerId: 'maya-patel',
      date: '2025-05-07',
      startTime: '09:00',
      endTime: '10:00',
      time: '9:00–10:00 AM',
      repeatUntil: null,
      remarks: 'Bring gloves',
    })

    expect(await store.list('coordinator-a')).toHaveLength(1)
    expect(await store.list('coordinator-b')).toEqual([])
  })

  it('loads and inserts shift assignments for the signed-in user in Supabase', async () => {
    const row = {
      shift_id: 'shift-1',
      user_id: 'coordinator-uuid',
      activity_id: 'garden-18',
      volunteer_id: 'maya-patel',
      shift_date: '2025-05-07',
      start_time: '14:00:00',
      end_time: '15:30:00',
      repeat_until: '2025-05-14',
      remarks: 'Bring gloves',
    }
    const rows = []
    let inserted
    const builder = {
      select: vi.fn(() => builder),
      eq: vi.fn(() => builder),
      order: vi.fn(async () => ({ data: rows, error: null })),
      insert: vi.fn((value) => {
        inserted = value
        return builder
      }),
      single: vi.fn(async () => {
        rows.push(row)
        return { data: row, error: null }
      }),
    }
    const client = { from: vi.fn(() => builder) }
    const store = createShiftAssignmentStore({ client, storage: memoryStorage() })
    const assignment = {
      activityId: 'garden-18',
      volunteerId: 'maya-patel',
      date: '2025-05-07',
      startTime: '14:00',
      endTime: '15:30',
      repeatUntil: '2025-05-14',
      remarks: 'Bring gloves',
    }

    const saved = await store.add('coordinator-uuid', assignment)
    expect(inserted).toEqual({
      user_id: 'coordinator-uuid',
      activity_id: 'garden-18',
      volunteer_id: 'maya-patel',
      shift_date: '2025-05-07',
      start_time: '14:00',
      end_time: '15:30',
      repeat_until: '2025-05-14',
      remarks: 'Bring gloves',
    })
    expect(saved.time).toBe('2:00–3:30 PM')
    expect(await store.list('coordinator-uuid')).toEqual([saved])
  })

  it('updates a saved assignment for the signed-in coordinator', async () => {
    const row = {
      shift_id: 'shift-1',
      user_id: 'coordinator-uuid',
      activity_id: 'garden-18',
      volunteer_id: 'theo-clarke',
      shift_date: '2025-05-07',
      start_time: '14:00:00',
      end_time: '15:30:00',
      repeat_until: null,
      remarks: 'Updated remarks',
    }
    let updated
    const builder = {
      update: vi.fn((value) => {
        updated = value
        return builder
      }),
      eq: vi.fn(() => builder),
      select: vi.fn(() => builder),
      single: vi.fn(async () => ({ data: row, error: null })),
    }
    const client = { from: vi.fn(() => builder) }
    const store = createShiftAssignmentStore({ client, storage: memoryStorage() })

    const saved = await store.update('coordinator-uuid', 'shift-1', {
      activityId: 'garden-18',
      volunteerId: 'theo-clarke',
      date: '2025-05-07',
      startTime: '14:00',
      endTime: '15:30',
      repeatUntil: null,
      remarks: 'Updated remarks',
    })

    expect(updated.remarks).toBe('Updated remarks')
    expect(builder.eq).toHaveBeenNthCalledWith(1, 'shift_id', 'shift-1')
    expect(builder.eq).toHaveBeenNthCalledWith(2, 'user_id', 'coordinator-uuid')
    expect(saved.remarks).toBe('Updated remarks')
  })
})