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
  it('returns no sample assignments when local storage is empty', async () => {
    const store = createShiftAssignmentStore({ client: null, storage: memoryStorage() })

    expect(await store.listForVolunteer('volunteer-maya')).toEqual([])
  })

  it('returns only assignments for the signed-in sample volunteer', async () => {
    const storage = memoryStorage()
    storage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'maya-shift',
          user_id: 'coordinator-a',
          activityId: 'garden-18',
          volunteerId: 'maya-patel',
          date: '2025-05-18',
          startTime: '09:00',
          endTime: '10:00',
          repeatUntil: null,
          remarks: '',
        },
        {
          id: 'theo-shift',
          user_id: 'coordinator-a',
          activityId: 'garden-18',
          volunteerId: 'theo-clarke',
          date: '2025-05-18',
          startTime: '10:00',
          endTime: '11:00',
          repeatUntil: null,
          remarks: '',
        },
      ]),
    )
    const store = createShiftAssignmentStore({ client: null, storage })

    expect(await store.listForVolunteer('volunteer-maya')).toEqual([
      expect.objectContaining({ id: 'maya-shift', volunteerId: 'maya-patel' }),
    ])
    expect(await store.listForVolunteer('volunteer-other')).toEqual([])
  })

  it('loads the signed-in volunteer assignments through the scoped Supabase RPC', async () => {
    const row = {
      shift_id: 'shift-1',
      user_id: 'coordinator-uuid',
      activity_id: 'garden-18',
      volunteer_id: 'volunteer-uuid',
      shift_date: '2025-05-18',
      start_time: '09:00:00',
      end_time: '10:00:00',
      repeat_until: null,
      remarks: 'Bring gloves',
    }
    const client = {
      rpc: vi.fn(async () => ({ data: [row], error: null })),
    }
    const store = createShiftAssignmentStore({ client, storage: memoryStorage() })

    expect(await store.listForVolunteer('volunteer-uuid')).toEqual([
      expect.objectContaining({
        id: 'shift-1',
        activityId: 'garden-18',
        volunteerId: 'volunteer-uuid',
        date: '2025-05-18',
        time: '9:00–10:00 AM',
      }),
    ])
    expect(client.rpc).toHaveBeenCalledWith('list_my_shift_assignments')
  })

  it('keeps removed activity shifts separated by coordinator', async () => {
    const storage = memoryStorage()
    const store = createShiftAssignmentStore({ client: null, storage })
    await store.excludeActivityShift('coordinator-a', 'garden-18', '2025-05-18')

    expect(await store.listExcludedActivityShifts('coordinator-a')).toEqual([
      {
        user_id: 'coordinator-a',
        activityId: 'garden-18',
        date: '2025-05-18',
      },
    ])
    expect(await store.listExcludedActivityShifts('coordinator-b')).toEqual([])
  })

  it('does not duplicate an activity shift removal', async () => {
    const storage = memoryStorage()
    const store = createShiftAssignmentStore({ client: null, storage })
    await store.excludeActivityShift('coordinator-a', 'garden-18', '2025-05-18')
    await store.excludeActivityShift('coordinator-a', 'garden-18', '2025-05-18')

    expect(await store.listExcludedActivityShifts('coordinator-a')).toHaveLength(1)
  })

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

  it('deletes only the signed-in coordinator’s local shift assignment', async () => {
    const storage = memoryStorage()
    const store = createShiftAssignmentStore({ client: null, storage })
    const assignment = {
      activityId: 'garden-18',
      volunteerId: 'maya-patel',
      date: '2025-05-07',
      startTime: '09:00',
      endTime: '10:00',
      repeatUntil: null,
      remarks: '',
    }
    const saved = await store.add('coordinator-a', assignment)

    await expect(store.delete('coordinator-b', saved.id)).rejects.toThrow(
      'This shift assignment could not be found.',
    )
    await store.delete('coordinator-a', saved.id)

    expect(await store.list('coordinator-a')).toEqual([])
  })

  it('deletes a Supabase shift assignment for the signed-in coordinator', async () => {
    const builder = {
      delete: vi.fn(() => builder),
      eq: vi.fn(() => builder),
      select: vi.fn(() => builder),
      maybeSingle: vi.fn(async () => ({ data: { shift_id: 'shift-1' }, error: null })),
    }
    const client = { from: vi.fn(() => builder) }
    const store = createShiftAssignmentStore({ client, storage: memoryStorage() })

    await store.delete('coordinator-uuid', 'shift-1')

    expect(client.from).toHaveBeenCalledWith('shift_assignment')
    expect(builder.eq).toHaveBeenNthCalledWith(1, 'shift_id', 'shift-1')
    expect(builder.eq).toHaveBeenNthCalledWith(2, 'user_id', 'coordinator-uuid')
  })
})