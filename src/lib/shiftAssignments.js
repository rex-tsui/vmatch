import { createSupabaseClient } from './supabase.js'

const STORAGE_KEY = 'vmatch.coordinator-shift-assignments'

function formatTimeRange(start, end) {
  const format = (value) => {
    const [hours, minutes] = value.slice(0, 5).split(':').map(Number)
    const suffix = hours < 12 ? 'AM' : 'PM'
    return {
      time: `${hours % 12 || 12}:${String(minutes).padStart(2, '0')}`,
      suffix,
    }
  }
  const startTime = format(start)
  const endTime = format(end)
  const startLabel =
    startTime.suffix === endTime.suffix ? startTime.time : `${startTime.time} ${startTime.suffix}`
  return `${startLabel}–${endTime.time} ${endTime.suffix}`
}

function fromRow(row) {
  const startTime = row.start_time.slice(0, 5)
  const endTime = row.end_time.slice(0, 5)
  return {
    id: row.shift_id,
    userId: row.user_id,
    activityId: row.activity_id,
    volunteerId: row.volunteer_id,
    date: row.shift_date,
    startTime,
    endTime,
    time: formatTimeRange(startTime, endTime),
    repeatUntil: row.repeat_until,
    remarks: row.remarks,
  }
}

function validateLocalAssignments(value) {
  if (
    !Array.isArray(value) ||
    value.some(
      (assignment) =>
        typeof assignment.activityId !== 'string' ||
        typeof assignment.date !== 'string' ||
        typeof assignment.volunteerId !== 'string',
    )
  ) {
    throw new Error('Saved shift assignments have an invalid format.')
  }
  return value
}

function localId() {
  return globalThis.crypto.randomUUID()
}

export function createShiftAssignmentStore({
  client = createSupabaseClient(),
  storage = globalThis.localStorage,
} = {}) {
  return {
    async list(userId) {
      if (!userId) {
        throw new Error('Sign in to view shift assignments.')
      }
      if (client) {
        const { data, error } = await client
          .from('shift_assignment')
          .select(
            'shift_id, user_id, activity_id, volunteer_id, shift_date, start_time, end_time, repeat_until, remarks',
          )
          .eq('user_id', userId)
          .order('shift_date', { ascending: true })
        if (error) {
          throw new Error(`Shift assignments could not be loaded: ${error.message}`)
        }
        return data.map(fromRow)
      }

      const saved = storage.getItem(STORAGE_KEY)
      if (!saved) {
        return []
      }
      const assignments = validateLocalAssignments(JSON.parse(saved))
      const migrated = assignments.map((assignment) => ({
        ...assignment,
        id: assignment.id ?? localId(),
        user_id: assignment.user_id ?? userId,
      }))
      if (
        migrated.some(
          (assignment, index) =>
            assignment.user_id !== assignments[index].user_id ||
            assignment.id !== assignments[index].id,
        )
      ) {
        storage.setItem(STORAGE_KEY, JSON.stringify(migrated))
      }
      return migrated
        .filter((assignment) => assignment.user_id === userId)
        .map((assignment) => ({ ...assignment, userId: assignment.user_id }))
    },

    async add(userId, assignment) {
      if (!userId) {
        throw new Error('Sign in to save shift assignments.')
      }
      const value = {
        user_id: userId,
        activity_id: assignment.activityId,
        volunteer_id: assignment.volunteerId,
        shift_date: assignment.date,
        start_time: assignment.startTime,
        end_time: assignment.endTime,
        repeat_until: assignment.repeatUntil,
        remarks: assignment.remarks,
      }
      if (client) {
        const { data, error } = await client
          .from('shift_assignment')
          .insert(value)
          .select(
            'shift_id, user_id, activity_id, volunteer_id, shift_date, start_time, end_time, repeat_until, remarks',
          )
          .single()
        if (error) {
          throw new Error(`Shift assignment could not be saved: ${error.message}`)
        }
        return fromRow(data)
      }

      const assignments = validateLocalAssignments(
        JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]'),
      )
      const localAssignment = {
        ...assignment,
        id: localId(),
        user_id: userId,
      }
      storage.setItem(STORAGE_KEY, JSON.stringify([...assignments, localAssignment]))
      return { ...localAssignment, userId }
    },

    async update(userId, assignmentId, assignment) {
      if (!userId || !assignmentId) {
        throw new Error('Sign in to update shift assignments.')
      }
      const value = {
        activity_id: assignment.activityId,
        volunteer_id: assignment.volunteerId,
        shift_date: assignment.date,
        start_time: assignment.startTime,
        end_time: assignment.endTime,
        repeat_until: assignment.repeatUntil,
        remarks: assignment.remarks,
      }
      if (client) {
        const { data, error } = await client
          .from('shift_assignment')
          .update(value)
          .eq('shift_id', assignmentId)
          .eq('user_id', userId)
          .select(
            'shift_id, user_id, activity_id, volunteer_id, shift_date, start_time, end_time, repeat_until, remarks',
          )
          .single()
        if (error) {
          throw new Error(`Shift assignment could not be updated: ${error.message}`)
        }
        return fromRow(data)
      }

      const assignments = validateLocalAssignments(
        JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]'),
      )
      const index = assignments.findIndex(
        (item) => item.id === assignmentId && (item.user_id ?? userId) === userId,
      )
      if (index === -1) {
        throw new Error('This shift assignment could not be found.')
      }
      const updated = {
        ...assignments[index],
        ...assignment,
        id: assignmentId,
        user_id: userId,
      }
      assignments[index] = updated
      storage.setItem(STORAGE_KEY, JSON.stringify(assignments))
      return { ...updated, userId }
    },
  }
}