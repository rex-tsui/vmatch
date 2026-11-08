import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Users } from 'lucide-react'
import { useAuth } from '../auth/useAuth.js'
import { TextField } from '../components/Fields.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { weekdays } from '../lib/timetable.js'
import { createActivityStore } from '../lib/activityStore.js'
import { createShiftAssignmentStore } from '../lib/shiftAssignments.js'
import { commaList, dottedList, listItems } from '../lib/accounts.js'
import { useLocation, useNavigate } from 'react-router-dom'
const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const hours = Math.floor(index / 2)
  const minutes = index % 2 === 0 ? '00' : '30'
  return `${String(hours).padStart(2, '0')}:${minutes}`
})

function normalizeTime(value) {
  return typeof value === 'string' ? value.slice(0, 5) : ''
}

function activityTimeOptions(startTime, endTime) {
  const start = normalizeTime(startTime)
  const end = normalizeTime(endTime)
  const options = new Set(TIME_OPTIONS)
  if (start) options.add(start)
  if (end) options.add(end)
  return [...options]
    .filter((time) => (!start || time >= start) && (!end || time <= end))
    .sort()
}

function defaultShiftEnd(startTime, endTime) {
  const start = normalizeTime(startTime)
  const end = normalizeTime(endTime)
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }
  const options = activityTimeOptions(start, end).filter(
    (time) => time > start && time <= (end || '23:59'),
  )
  const oneHourLater = toMinutes(start) + 60
  return options.find((time) => toMinutes(time) >= oneHourLater) ?? options.at(-1) ?? ''
}

function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date, days) {
  const result = new Date(`${date}T12:00:00`)
  result.setDate(result.getDate() + days)
  return dateKey(result)
}

function clampDate(date, start, end) {
  return date < start ? start : date > end ? end : date
}

function formatTimeRange(start, end) {
  const format = (value) => {
    const [hours, minutes] = value.split(':').map(Number)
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

function applicationPreference(volunteers, volunteerId, date) {
  const volunteer = volunteers.find((item) => item.id === volunteerId)
  return volunteer?.availability?.find(
    (item) => item.date === date && item.startTime && item.endTime,
  ) ?? null
}

function Calendar({ activity, activities }) {
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const assignmentStore = useMemo(() => createShiftAssignmentStore(), [])
  const [monthView, setMonthView] = useState(() => ({
    activityId: activity.id,
    month: new Date(`${activity.dateKey}T12:00:00`),
  }))
  const [editing, setEditing] = useState(false)
  const [selectedDate, setSelectedDate] = useState('')
  const [detailsDate, setDetailsDate] = useState('')
  const [addShiftOpen, setAddShiftOpen] = useState(false)
  const [shiftDialogMode, setShiftDialogMode] = useState('add')
  const [editingShiftId, setEditingShiftId] = useState('')
  const [formActivityId, setFormActivityId] = useState(activity.id)
  const [shiftDate, setShiftDate] = useState(activity.dateKey)
  const [shiftStartTime, setShiftStartTime] = useState(normalizeTime(activity.startTime) || '09:00')
  const [shiftEndTime, setShiftEndTime] = useState(() =>
    defaultShiftEnd(normalizeTime(activity.startTime) || '09:00', activity.endTime),
  )
  const [shiftRepeats, setShiftRepeats] = useState(false)
  const [repeatUntil, setRepeatUntil] = useState(() => addDays(activity.dateKey, 7))
  const [remarks, setRemarks] = useState('')
  const [shiftVolunteerId, setShiftVolunteerId] = useState(activity.volunteers[0]?.id ?? '')
  const [formError, setFormError] = useState('')
  const [pendingOperations, setPendingOperations] = useState([])
  const [confirmation, setConfirmation] = useState('')
  const [deleteConfirmation, setDeleteConfirmation] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pendingNavigation, setPendingNavigation] = useState('')
  const formActivity = activities.find((item) => item.id === formActivityId) ?? activity
  const firstActivityDate = formActivity.dateKey
  const lastActivityDate = formActivity.endDate || formActivity.dateKey
  const canRepeat = firstActivityDate !== lastActivityDate
  const [savedAssignments, setSavedAssignments] = useState({
    items: [],
    excludedActivityShifts: [],
    error: '',
    loading: true,
  })
  const month =
    monthView.activityId === activity.id
      ? monthView.month
      : new Date(`${activity.dateKey}T12:00:00`)
  const singleDayActivity = activity.dateKey === (activity.endDate || activity.dateKey)
  const activityDate = new Date(`${activity.dateKey}T12:00:00`)
  const activityDateLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(activityDate)
  useEffect(() => {
    let active = true
    Promise.all([
      assignmentStore.list(session?.id),
      assignmentStore.listExcludedActivityShifts(session?.id),
    ])
      .then(([items, excludedActivityShifts]) => {
        if (active) {
          setSavedAssignments({ items, excludedActivityShifts, error: '', loading: false })
        }
      })
      .catch((error) => {
        if (active) {
          setSavedAssignments({
            items: [],
            excludedActivityShifts: [],
            error: error instanceof Error ? error.message : 'Shift assignments could not be loaded.',
            loading: false,
          })
        }
      })
    return () => {
      active = false
    }
  }, [assignmentStore, session?.id])
  const calendarAssignments = useMemo(
    () =>
      pendingOperations.reduce((items, operation) => {
        if (operation.type === 'removeActivityShift') {
          return items
        }
        if (operation.type === 'add') {
          return [...items, operation.assignment]
        }
        if (operation.type === 'delete') {
          return items.filter((item) => item.id !== operation.assignment.id)
        }
        return items.map((item) =>
          item.id === operation.assignment.id ? operation.assignment : item,
        )
      }, savedAssignments.items),
    [pendingOperations, savedAssignments.items],
  )
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1)
  const calendarStart = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth(),
    1 - ((monthStart.getDay() + 6) % 7),
  )
  const days = Array.from(
    { length: 42 },
    (_, index) =>
      new Date(calendarStart.getFullYear(), calendarStart.getMonth(), calendarStart.getDate() + index),
  )
  const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(month)
  const visibleShifts = (date) => {
    const dayKey = dateKey(date)
    const assigned = calendarAssignments
      .filter((item) => {
        if (item.activityId !== activity.id) {
          return false
        }
        if (item.date > dayKey) {
          return false
        }
        if (item.repeatUntil) {
          return dayKey <= item.repeatUntil && date.getDay() === new Date(`${item.date}T12:00:00`).getDay()
        }
        return item.date === dayKey
      })
      .map((item) => {
        const assignedActivity = activities.find(
          (activityItem) => activityItem.id === item.activityId,
        )
        const volunteer = assignedActivity?.volunteers.find(
          (volunteerItem) => volunteerItem.id === item.volunteerId,
        )
        return {
          id: `${item.activityId}-${item.volunteerId}-${dayKey}`,
          assignmentId: item.id,
          activityId: item.activityId,
          date: item.date,
          volunteerId: item.volunteerId,
          startTime: item.startTime,
          endTime: item.endTime,
          repeatUntil: item.repeatUntil,
          time:
            item.time ||
            (item.startTime && item.endTime
              ? formatTimeRange(item.startTime, item.endTime)
              : ''),
          activityTitle: assignedActivity?.title ?? 'Shift',
          volunteer,
          place: assignedActivity?.place ?? '',
          remarks: item.remarks ?? '',
        }
      })
    return assigned
  }
  const detailShifts = detailsDate
    ? visibleShifts(new Date(`${detailsDate}T12:00:00`))
    : []

  function stageAssignment(assignment) {
    const persisted = savedAssignments.items.some((item) => item.id === editingShiftId)
    const id = editingShiftId || `pending-${globalThis.crypto.randomUUID()}`
    const nextAssignment = { ...assignment, id, userId: session?.id }
    setPendingOperations((current) => {
      const operation = current.find((item) => item.assignment.id === editingShiftId)
      if (operation) {
        return current.map((item) =>
          item.id === operation.id ? { ...item, assignment: nextAssignment } : item,
        )
      }
      return [
        ...current,
        {
          id: globalThis.crypto.randomUUID(),
          type: persisted ? 'update' : 'add',
          assignment: nextAssignment,
        },
      ]
    })
    setAddShiftOpen(false)
    setSelectedDate('')
    setFormError('')
  }

  function stageDeleteShift() {
    if (editingShiftId) {
      const savedAssignment = savedAssignments.items.find((item) => item.id === editingShiftId)
      setPendingOperations((current) => {
        const existing = current.find((item) => item.assignment.id === editingShiftId)
        if (existing?.type === 'add') {
          return current.filter((item) => item.id !== existing.id)
        }
        if (existing) {
          return current.map((item) =>
            item.id === existing.id
              ? { ...item, type: 'delete', assignment: savedAssignment ?? item.assignment }
              : item,
          )
        }
        if (!savedAssignment) {
          return current
        }
        return [
          ...current,
          {
            id: globalThis.crypto.randomUUID(),
            type: 'delete',
            assignment: savedAssignment,
          },
        ]
      })
    } else {
      const assignment = {
        id: `activity-${formActivity.id}-${shiftDate}`,
        activityId: formActivity.id,
        date: shiftDate,
      }
      setPendingOperations((current) =>
        current.some(
          (item) =>
            item.type === 'removeActivityShift' &&
            item.assignment.activityId === assignment.activityId &&
            item.assignment.date === assignment.date,
        )
          ? current
          : [
            ...current,
            {
              id: globalThis.crypto.randomUUID(),
              type: 'removeActivityShift',
              assignment,
            },
          ],
      )
    }
    setDeleteConfirmation(false)
    setAddShiftOpen(false)
    setSelectedDate('')
    setFormError('')
  }

  function openAddShift(date = dateKey(new Date())) {
    const selectedDate = clampDate(date, activity.dateKey, activity.endDate || activity.dateKey)
    const volunteerId = activity.volunteers[0]?.id ?? ''
    const preference = applicationPreference(activity.volunteers, volunteerId, selectedDate)
    setShiftDialogMode('add')
    setEditingShiftId('')
    setFormActivityId(activity.id)
    setMonthView({ activityId: activity.id, month: new Date(`${selectedDate}T12:00:00`) })
    setSelectedDate(selectedDate)
    setShiftDate(selectedDate)
    const startTime =
      preference?.startTime ?? (normalizeTime(activity.startTime) || '09:00')
    setShiftStartTime(startTime)
    setShiftEndTime(
      preference?.endTime ?? defaultShiftEnd(startTime, activity.endTime),
    )
    setShiftRepeats(false)
    setRepeatUntil(clampDate(addDays(selectedDate, 7), selectedDate, activity.endDate || activity.dateKey))
    setRemarks('')
    setShiftVolunteerId(activity.volunteers[0]?.id ?? '')
    setFormError('')
    setAddShiftOpen(true)
  }

  function openEditShift(shift) {
    const shiftActivity = activities.find((item) => item.id === shift.activityId) ?? activity
    const assignment =
      calendarAssignments.find((item) => item.id === shift.assignmentId) ??
      calendarAssignments.find(
        (item) =>
          item.activityId === shift.activityId &&
          item.date === shift.date &&
          item.volunteerId === shift.volunteerId,
      )
    setShiftDialogMode('edit')
    setEditingShiftId(assignment?.id ?? '')
    setFormActivityId(assignment?.activityId ?? shift.activityId)
    setSelectedDate(assignment?.date ?? shift.date)
    setShiftDate(assignment?.date ?? shift.date)
    const startTime =
      normalizeTime(assignment?.startTime ?? shift.startTime ?? shiftActivity.startTime) || '09:00'
    setShiftStartTime(startTime)
    setShiftEndTime(
      normalizeTime(assignment?.endTime ?? shift.endTime) ||
        defaultShiftEnd(startTime, shiftActivity.endTime),
    )
    setShiftRepeats(
      Boolean(assignment?.repeatUntil) &&
        shiftActivity.dateKey !== (shiftActivity.endDate || shiftActivity.dateKey),
    )
    setRepeatUntil(
      assignment?.repeatUntil ??
      clampDate(addDays(shift.date, 7), shiftActivity.dateKey, shiftActivity.endDate || shiftActivity.dateKey),
    )
    setRemarks(assignment?.remarks ?? shift.remarks ?? '')
    setShiftVolunteerId(assignment?.volunteerId ?? shift.volunteerId ?? '')
    setFormError('')
    setAddShiftOpen(true)
  }

  const selectedVolunteerPreference = applicationPreference(
    formActivity.volunteers,
    shiftVolunteerId,
    shiftDate,
  )
  const outsidePreferredTime =
    selectedVolunteerPreference?.startTime &&
    selectedVolunteerPreference?.endTime &&
    shiftStartTime &&
    shiftEndTime &&
    shiftEndTime > shiftStartTime &&
    (shiftStartTime < selectedVolunteerPreference.startTime ||
      shiftEndTime > selectedVolunteerPreference.endTime)

  async function addShift(event) {
    event.preventDefault()
    const repeats = canRepeat && shiftRepeats
    if (!shiftDate || !shiftStartTime || !shiftEndTime || !shiftVolunteerId) {
      setFormError('Choose a volunteer, date, and time.')
      return
    }
    if (shiftDate < firstActivityDate || shiftDate > lastActivityDate) {
      setFormError('Shift date must be within the activity date range.')
      return
    }
    if (shiftEndTime <= shiftStartTime) {
      setFormError('End time must be after start time.')
      return
    }
    if (repeats && (!repeatUntil || repeatUntil < shiftDate)) {
      setFormError('Choose an end date on or after the first shift date.')
      return
    }
    if (repeats && repeatUntil > lastActivityDate) {
      setFormError('Repeat end date must be within the activity date range.')
      return
    }
    const newDates = []
    const start = new Date(`${shiftDate}T12:00:00`)
    const end = repeats ? new Date(`${repeatUntil}T12:00:00`) : start
    for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 7)) {
      newDates.push(dateKey(date))
    }
    const hasDuplicate = newDates.some((date) =>
      calendarAssignments.some(
        (item) =>
          (!editingShiftId || item.id !== editingShiftId) &&
          item.activityId === formActivity.id &&
          item.volunteerId === shiftVolunteerId &&
          date >= item.date &&
          (item.repeatUntil
            ? date <= item.repeatUntil &&
            new Date(`${date}T12:00:00`).getDay() === new Date(`${item.date}T12:00:00`).getDay()
            : date === item.date),
      ),
    )
    if (hasDuplicate) {
      setFormError('This volunteer already has a shift on one or more of these dates.')
      return
    }
    const assignment = {
      activityId: formActivity.id,
      date: shiftDate,
      volunteerId: shiftVolunteerId,
      startTime: shiftStartTime,
      endTime: shiftEndTime,
      time: formatTimeRange(shiftStartTime, shiftEndTime),
      repeatUntil: repeats ? repeatUntil : null,
      remarks: remarks.trim(),
    }
    stageAssignment(assignment)
  }

  async function savePendingAndFinish() {
    if (saving) {
      return
    }
    setSaving(true)
    try {
      for (const operation of [...pendingOperations]) {
        if (operation.type === 'removeActivityShift') {
          await assignmentStore.excludeActivityShift(
            session?.id,
            operation.assignment.activityId,
            operation.assignment.date,
          )
          setSavedAssignments((current) => ({
            ...current,
            excludedActivityShifts: [...current.excludedActivityShifts, operation.assignment],
            error: '',
            loading: false,
          }))
        } else if (operation.type === 'delete') {
          await assignmentStore.delete(session?.id, operation.assignment.id)
          setSavedAssignments((current) => ({
            ...current,
            items: current.items.filter((item) => item.id !== operation.assignment.id),
            error: '',
            loading: false,
          }))
        } else {
          const saved =
            operation.type === 'update'
              ? await assignmentStore.update(session?.id, operation.assignment.id, operation.assignment)
              : await assignmentStore.add(session?.id, operation.assignment)
          setSavedAssignments((current) => ({
            items:
              operation.type === 'update'
                ? current.items.map((item) =>
                  item.id === operation.assignment.id ? saved : item,
                )
                : [...current.items, saved],
            excludedActivityShifts: current.excludedActivityShifts,
            error: '',
            loading: false,
          }))
        }
        setPendingOperations((current) => current.filter((item) => item.id !== operation.id))
      }
      setConfirmation('')
      setEditing(false)
      setSelectedDate('')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Shift changes could not be saved.')
      setConfirmation('')
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!pendingOperations.length) return undefined
    const warnBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    const interceptNavigation = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const target = event.target
      const link = target instanceof Element ? target.closest('a[href]') : null
      if (!link || link.target || link.hasAttribute('download')) return
      const destination = new URL(link.href, window.location.href)
      if (destination.origin !== window.location.origin) return
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search &&
        destination.hash === window.location.hash
      ) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      setPendingNavigation(`${destination.pathname}${destination.search}${destination.hash}`)
      setConfirmation('leave')
    }
    const interceptHistoryNavigation = (event) => {
      const destination = `${window.location.pathname}${window.location.search}${window.location.hash}`
      event.preventDefault()
      event.stopImmediatePropagation()
      window.history.pushState(
        window.history.state,
        '',
        `${location.pathname}${location.search}${location.hash}`,
      )
      setPendingNavigation(destination)
      setConfirmation('leave')
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    document.addEventListener('click', interceptNavigation, true)
    window.addEventListener('popstate', interceptHistoryNavigation, true)
    return () => {
      window.removeEventListener('beforeunload', warnBeforeUnload)
      document.removeEventListener('click', interceptNavigation, true)
      window.removeEventListener('popstate', interceptHistoryNavigation, true)
    }
  }, [location.hash, location.pathname, location.search, pendingOperations.length])

  function confirmLeaveWithoutSaving() {
    const destination = pendingNavigation
    setPendingNavigation('')
    setConfirmation('')
    setPendingOperations([])
    if (destination) navigate(destination)
  }

  return (
    <section
      aria-labelledby="shift-calendar-label"
      className="rounded-xl bg-white p-4 shadow-sm"
    >
      <p id="shift-calendar-label" className="text-sm font-semibold tracking-[0.14em] text-[#0F766E]">
        SHIFT CALENDAR
      </p>
      <h2 id="shift-calendar-heading" className="mt-2 text-2xl font-semibold text-[#1F2937]">
        {singleDayActivity ? activityDateLabel : monthLabel}
      </h2>
      <div className="mt-4 flex items-center gap-2">
        {!singleDayActivity ? (
          <>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() =>
                setMonthView((current) => {
                  const currentMonth =
                    current.activityId === activity.id
                      ? current.month
                      : new Date(`${activity.dateKey}T12:00:00`)
                  return {
                    activityId: activity.id,
                    month: new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
                  }
                })
              }
              className="flex size-10 items-center justify-center rounded-full border border-[#D1D5DB] text-[#1F2937]"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() =>
                setMonthView((current) => {
                  const currentMonth =
                    current.activityId === activity.id
                      ? current.month
                      : new Date(`${activity.dateKey}T12:00:00`)
                  return {
                    activityId: activity.id,
                    month: new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
                  }
                })
              }
              className="flex size-10 items-center justify-center rounded-full border border-[#D1D5DB] text-[#1F2937]"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </>
        ) : null}
        {editing ? (
          <>
            <button
              type="button"
              onClick={() => openAddShift()}
              disabled={savedAssignments.loading || Boolean(savedAssignments.error)}
              className="rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white"
            >
              Add shift
            </button>
            <button
              type="button"
              onClick={savePendingAndFinish}
              disabled={saving || savedAssignments.loading || Boolean(savedAssignments.error)}
              aria-pressed={editing}
              className="ml-1 rounded-full border border-[#D1D5DB] px-5 py-2 text-sm font-medium text-[#0F766E] disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Done'}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-pressed={editing}
            className="ml-1 rounded-full border border-[#D1D5DB] px-5 py-2 text-sm font-medium text-[#0F766E]"
          >
            Edit
          </button>
        )}
      </div>

      {singleDayActivity ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-[#D1D5DB]">
          <div className="flex items-center gap-3 border-b border-[#D1D5DB] bg-[#F3F4F6] px-4 py-3">
            <CalendarDays size={20} className="text-[#0F766E]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#1F2937]">{activityDateLabel}</p>
              <p className="text-sm text-[#6B7280]">One-day activity</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 p-3">
            {visibleShifts(activityDate).map((shift) =>
              editing ? (
                <button
                  key={shift.id}
                  type="button"
                  aria-label={`Edit shift: ${shift.volunteer?.name ?? 'Volunteer'}, ${shift.time}`}
                  onClick={() => openEditShift(shift)}
                  className="flex flex-col gap-1 rounded-lg bg-[#F8F1EB] p-3 text-left"
                >
                  <span className="font-semibold text-[#1F2937]">
                    {shift.volunteer?.name ?? 'Volunteer'}
                  </span>
                  <span className="text-sm text-[#9A5B3C]">
                    {shift.time}
                  </span>
                </button>
              ) : (
                <button
                  key={shift.id}
                  type="button"
                  aria-label={`${shift.volunteer?.name ?? 'Volunteer'}, ${shift.time}`}
                  onClick={() => setDetailsDate(activity.dateKey)}
                  className="flex flex-col gap-1 rounded-lg bg-[#F8F1EB] p-3 text-left"
                >
                  <span className="font-semibold text-[#1F2937]">
                    {shift.volunteer?.name ?? 'Volunteer'}
                  </span>
                  <span className="text-sm text-[#9A5B3C]">
                    {shift.time}
                  </span>
                </button>
              ),
            )}
            {!visibleShifts(activityDate).length ? (
              <p className="px-1 py-2 text-sm text-[#6B7280]">No shifts assigned for this date.</p>
            ) : null}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-hidden rounded-xl border border-[#D1D5DB]">
            <div className="grid grid-cols-7 bg-[#F3F4F6]">
              {weekdays.map((day) => (
                <span
                  key={day}
                  className="border-r border-b border-[#D1D5DB] py-2 text-center text-[11px] font-semibold tracking-wide text-[#6B7280] last:border-r-0"
                >
                  {day.toUpperCase()}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((day) => {
                const key = dateKey(day)
                const inMonth = day.getMonth() === month.getMonth()
                const inActivityDateRange =
                  key >= activity.dateKey && key <= (activity.endDate || activity.dateKey)
                const shifts = visibleShifts(day)
                const selected = selectedDate === key
                const contents = (
                  <>
                    <span
                      className={`text-sm font-medium ${inMonth ? 'text-[#1F2937]' : 'text-[#9CA3AF]'
                        }`}
                    >
                      {day.getDate()}
                    </span>
                    <span className="mt-1 flex w-full flex-col gap-1">
                      {shifts.slice(0, 2).map((shift) => (
                        editing ? (
                          <span
                            key={shift.id}
                            title={`${shift.volunteer?.name ?? 'Volunteer'} · ${shift.time}`}
                            className="truncate rounded-md bg-[#F8F1EB] px-1 py-1 text-[9px] font-medium leading-tight text-[#9A5B3C]"
                          >
                            {shift.volunteer?.name ?? 'Volunteer'} · {shift.time}
                          </span>
                        ) : (
                          <button
                            key={shift.id}
                            type="button"
                            title={`${shift.volunteer?.name ?? 'Volunteer'} · ${shift.time}`}
                            aria-label={`${shift.volunteer?.name ?? 'Volunteer'}, ${shift.time}`}
                            onClick={() => setDetailsDate(key)}
                            className="w-full truncate rounded-md bg-[#F8F1EB] px-1 py-1 text-left text-[9px] font-medium leading-tight text-[#9A5B3C]"
                          >
                            {shift.volunteer?.name ?? 'Volunteer'} · {shift.time}
                          </button>
                        )
                      ))}
                      {shifts.length > 2 ? (
                        editing ? (
                          <span className="text-[10px] text-[#6B7280]">+{shifts.length - 2}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDetailsDate(key)}
                            aria-label={`Show all ${shifts.length} shifts`}
                            className="text-left text-[10px] text-[#0F766E]"
                          >
                            +{shifts.length - 2} more
                          </button>
                        )
                      ) : null}
                    </span>
                  </>
                )
                const cellClass = `flex min-h-[74px] min-w-0 flex-col items-start border-r border-b border-[#D1D5DB] p-1.5 text-left last:border-r-0 ${inMonth ? 'bg-white' : 'bg-[#F3F4F6]'
                  } ${selected ? 'ring-2 ring-inset ring-[#0F766E]' : ''}`

                return editing && inMonth ? (
                  <div
                    key={key}
                    className={`${cellClass} relative p-0`}
                  >
                    <button
                      type="button"
                      disabled={!inActivityDateRange}
                      aria-label={`Add shift on ${new Intl.DateTimeFormat('en', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                      }).format(day)}`}
                      onClick={() => openAddShift(key)}
                      className="absolute inset-0 disabled:cursor-not-allowed"
                    />
                    <span className="pointer-events-none relative z-10 p-1.5 text-sm font-medium text-[#1F2937]">
                      {day.getDate()}
                    </span>
                    <span className="relative z-10 flex w-full flex-col gap-1 px-1.5 pb-1.5">
                      {shifts.map((shift) => (
                        <button
                          key={shift.id}
                          type="button"
                          title={`${shift.volunteer?.name ?? 'Volunteer'} · ${shift.time}`}
                          aria-label={`Edit shift: ${shift.volunteer?.name ?? 'Volunteer'}, ${shift.time}`}
                          onClick={(event) => {
                            event.stopPropagation()
                            openEditShift(shift)
                          }}
                          className="w-full truncate rounded-md bg-[#F8F1EB] px-1 py-1 text-left text-[9px] font-medium leading-tight text-[#9A5B3C]"
                        >
                          {shift.volunteer?.name ?? 'Volunteer'} · {shift.time}
                        </button>
                      ))}
                    </span>
                  </div>
                ) : (
                  <div key={key} className={cellClass} aria-label={key}>
                    {contents}
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {savedAssignments.error ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {savedAssignments.error}
        </p>
      ) : null}
      {formError && !addShiftOpen ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {formError}
        </p>
      ) : null}

      {!editing ? (
        <p className="mt-4 text-sm leading-5 text-[#6B7280]">
          Calendar is read-only. Select Edit to manage shifts and volunteer assignments.
        </p>
      ) : null}

      {addShiftOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAddShiftOpen(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-shift-heading"
            className="max-h-[90vh] w-full max-w-[402px] overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 id="add-shift-heading" className="text-xl font-semibold text-[#1F2937]">
                {shiftDialogMode === 'edit' ? 'Edit shift' : 'Add shift'}
              </h3>
              <button
                type="button"
                onClick={() => setAddShiftOpen(false)}
                aria-label="Close add shift dialog"
                className="rounded-full px-3 py-1 text-sm text-[#6B7280]"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-sm text-[#6B7280]">{formActivity.title}</p>
            <form className="mt-4 flex flex-col gap-3" onSubmit={addShift}>
              <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                Volunteer
                <select
                  required
                  value={shiftVolunteerId}
                  onChange={(event) => {
                    const volunteerId = event.target.value
                    const preference = applicationPreference(
                      formActivity.volunteers,
                      volunteerId,
                      shiftDate,
                    )
                    setShiftVolunteerId(volunteerId)
                    if (preference) {
                      setShiftStartTime(preference.startTime)
                      setShiftEndTime(preference.endTime)
                    }
                  }}
                  disabled={!formActivity.volunteers.length}
                  className="rounded-xl border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm font-normal text-[#1F2937]"
                >
                  {formActivity.volunteers.map((volunteer) => (
                    <option key={volunteer.id} value={volunteer.id}>
                      {volunteer.name} — {volunteer.role}
                    </option>
                  ))}
                </select>
              </label>
              {selectedVolunteerPreference ? (
                <div className="rounded-xl bg-[#F0FDFA] p-3">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#0F766E]">
                    VOLUNTEER PREFERENCE
                  </p>
                  <p className="mt-2 text-sm text-[#1F2937]">
                    {new Intl.DateTimeFormat('en', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    }).format(new Date(`${selectedVolunteerPreference.date}T12:00:00`))}{' '}
                    · {selectedVolunteerPreference.startTime}–{selectedVolunteerPreference.endTime}
                  </p>
                </div>
              ) : null}
              <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                Date
                <input
                  type="date"
                  required
                  value={shiftDate}
                  onChange={(event) => {
                    const nextDate = event.target.value
                    setShiftDate(nextDate)
                    const preference = applicationPreference(
                      formActivity.volunteers,
                      shiftVolunteerId,
                      nextDate,
                    )
                    if (preference) {
                      setShiftStartTime(preference.startTime)
                      setShiftEndTime(preference.endTime)
                    }
                    if (nextDate) {
                      setMonthView({
                        activityId: activity.id,
                        month: new Date(`${nextDate}T12:00:00`),
                      })
                    }
                    if (shiftRepeats && nextDate) {
                      setRepeatUntil(
                        clampDate(addDays(nextDate, 7), nextDate, lastActivityDate),
                      )
                    }
                  }}
                  min={firstActivityDate}
                  max={lastActivityDate}
                  className="rounded-xl border border-[#D1D5DB] px-3 py-2.5 text-sm font-normal text-[#1F2937]"
                />
              </label>
              <TextField
                label="Start time"
                type="time"
                required
                step={1800}
                value={shiftStartTime}
                onChange={(event) => {
                  const nextStart = event.target.value
                  setShiftStartTime(nextStart)
                  if (shiftEndTime <= nextStart) {
                    setShiftEndTime(defaultShiftEnd(nextStart, ''))
                  }
                }}
              />
              <TextField
                label="End time"
                type="time"
                required
                step={1800}
                value={shiftEndTime}
                onChange={(event) => setShiftEndTime(event.target.value)}
              />
              {outsidePreferredTime ? (
                <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  This shift is outside {formActivity.volunteers.find(
                    (volunteer) => volunteer.id === shiftVolunteerId,
                  )?.name ?? 'the volunteer'}’s preferred time of{' '}
                  {selectedVolunteerPreference.startTime}–{selectedVolunteerPreference.endTime} on
                  this date.
                </p>
              ) : null}
              {canRepeat ? (
                <label className="flex items-center gap-2 text-sm text-[#374151]">
                  <input
                    type="checkbox"
                    checked={shiftRepeats}
                    onChange={(event) => {
                      setShiftRepeats(event.target.checked)
                      if (event.target.checked && shiftDate) {
                        setRepeatUntil(
                          clampDate(addDays(shiftDate, 7), shiftDate, lastActivityDate),
                        )
                      }
                    }}
                    className="size-4 accent-[#0F766E]"
                  />
                  Repeat weekly
                </label>
              ) : null}
              {canRepeat && shiftRepeats ? (
                <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                  Repeat until
                  <input
                    type="date"
                    required
                    min={shiftDate}
                    max={lastActivityDate}
                    value={repeatUntil}
                    onChange={(event) => setRepeatUntil(event.target.value)}
                    className="rounded-xl border border-[#D1D5DB] px-3 py-2.5 text-sm font-normal text-[#1F2937]"
                  />
                </label>
              ) : null}
              <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                Remarks
                <textarea
                  rows="3"
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  className="resize-y rounded-xl border border-[#D1D5DB] px-3 py-2.5 text-sm font-normal text-[#1F2937]"
                />
              </label>
              {formError || savedAssignments.error ? (
                <p role="alert" className="text-sm text-red-700">
                  {formError || savedAssignments.error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={
                  !formActivity.volunteers.length ||
                  savedAssignments.loading ||
                  Boolean(savedAssignments.error)
                }
                className="mt-1 rounded-full bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {shiftDialogMode === 'edit' ? 'Save changes' : 'Save shift'}
              </button>
              {shiftDialogMode === 'edit' ? (
                <button
                  type="button"
                  onClick={() => {
                    setFormError('')
                    setDeleteConfirmation(true)
                  }}
                  disabled={savedAssignments.loading || Boolean(savedAssignments.error)}
                  className="rounded-full border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 disabled:opacity-50"
                >
                  Delete shift
                </button>
              ) : null}
            </form>
          </section>
        </div>
      ) : null}

      {deleteConfirmation ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-3 sm:items-center">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-shift-heading"
            className="w-full max-w-[402px] rounded-2xl bg-white p-5 shadow-xl"
          >
            <h3 id="delete-shift-heading" className="text-xl font-semibold text-[#1F2937]">
              Delete shift?
            </h3>
            <p className="mt-2 text-sm leading-5 text-[#6B7280]">
              {editingShiftId && shiftRepeats
                ? 'This will delete this shift and all of its weekly repeats when you save.'
                : 'This shift will be removed from the timetable when you save your changes.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmation(false)}
                className="rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#374151]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={stageDeleteShift}
                className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white"
              >
                Delete shift
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {detailsDate ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetailsDate('')
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="shift-details-heading"
            className="max-h-[90vh] w-full max-w-[402px] overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="shift-details-heading" className="text-xl font-semibold text-[#1F2937]">
                  Shift details
                </h3>
                <p className="mt-1 text-sm text-[#6B7280]">
                  {new Intl.DateTimeFormat('en', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  }).format(new Date(`${detailsDate}T12:00:00`))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailsDate('')}
                aria-label="Close shift details"
                className="rounded-full px-3 py-1 text-sm text-[#6B7280]"
              >
                Close
              </button>
            </div>
            <ul className="mt-4 flex flex-col gap-3">
              {detailShifts.map((shift) => (
                <li key={shift.id} className="rounded-xl bg-[#F3F4F6] p-3">
                  {shift.volunteer ? (
                    <h4 className="font-semibold text-[#1F2937]">
                      {shift.volunteer.name}
                    </h4>
                  ) : shift.volunteers?.length ? (
                    <h4 className="font-semibold text-[#1F2937]">
                      Volunteers: {shift.volunteers.map((volunteer) => volunteer.name).join(', ')}
                    </h4>
                  ) : null}
                  {shift.remarks ? (
                    <p className="mt-2 text-sm text-[#1F2937]">Remarks: {shift.remarks}</p>
                  ) : null}
                  <p className="mt-1 text-sm text-[#6B7280]">{shift.time}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {confirmation ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-3 sm:items-center">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="unsaved-shifts-heading"
            className="w-full max-w-[402px] rounded-2xl bg-white p-5 shadow-xl"
          >
            <h3 id="unsaved-shifts-heading" className="text-xl font-semibold text-[#1F2937]">
              Leave without saving?
            </h3>
            <p className="mt-2 text-sm leading-5 text-[#6B7280]">
              You have unsaved shift changes. Leaving now will discard them.
            </p>
            {formError ? (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {formError}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmation('')
                  setPendingNavigation('')
                }}
                className="rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#374151]"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={confirmLeaveWithoutSaving}
                className="rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white"
              >
                Leave without saving
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  )
}

export function CoordinatorTimetable() {
  const { session, activities: activitiesApi } = useAuth()
  const [selectedId, setSelectedId] = useState('')
  const [selectedVolunteer, setSelectedVolunteer] = useState(null)
  const [showAllVolunteers, setShowAllVolunteers] = useState(false)
  const activityStore = useMemo(() => createActivityStore(), [])
  const [activityState, setActivityState] = useState({ items: [], error: '', loading: true })
  const [volunteerProfiles, setVolunteerProfiles] = useState({
    activityId: '',
    items: [],
    error: '',
    loading: true,
  })
  const matchingVolunteerProfiles = volunteerProfiles.activityId === selectedId
  const volunteers = useMemo(
    () => (matchingVolunteerProfiles ? volunteerProfiles.items : []),
    [matchingVolunteerProfiles, volunteerProfiles.items],
  )
  const volunteerProfilesLoading = Boolean(selectedId) &&
    (!matchingVolunteerProfiles || volunteerProfiles.loading)
  const volunteerProfilesError = matchingVolunteerProfiles ? volunteerProfiles.error : ''
  const activities = useMemo(
    () =>
      activityState.items.map((activity) => ({
        ...activity,
        volunteers: activity.id === selectedId ? volunteers : [],
      })),
    [activityState.items, selectedId, volunteers],
  )
  const selectedActivity = activities.find((activity) => activity.id === selectedId)

  useEffect(() => {
    let active = true
    activityStore
      .listForCoordinator(session?.id)
      .then((items) => {
        if (active) {
          setActivityState({ items, error: '', loading: false })
          setSelectedId(items[0]?.id ?? '')
        }
      })
      .catch((error) => {
        if (active) {
          setActivityState({
            items: [],
            error: error instanceof Error ? error.message : 'Activities could not be loaded.',
            loading: false,
          })
        }
      })
    return () => {
      active = false
    }
  }, [activityStore, session?.id])

  useEffect(() => {
    if (!selectedId) return undefined
    let active = true
    Promise.resolve()
      .then(async () => {
        if (!activitiesApi?.listApplicants || !activitiesApi?.getApplicantProfile) {
          throw new Error('Applicant profiles could not be loaded.')
        }
        const applicants = await activitiesApi.listApplicants(selectedId)
        return Promise.all(
          applicants.map(async (applicant) => {
            const profile = await activitiesApi.getApplicantProfile(selectedId, applicant.profileId)
            return {
              id: applicant.profileId,
              name: profile?.fullName ?? applicant.name ?? 'Volunteer',
              role: 'Volunteer',
              districts: profile?.districts ?? '',
              skills: profile?.skills ?? '',
              languages: profile?.languages ?? '',
              causes: profile?.causes ?? '',
              days: profile?.days ?? '',
              timeOfDay: profile?.timeOfDay ?? '',
              availability: profile?.availability ?? applicant.availability ?? [],
              about: profile?.about ?? '',
              experience: profile?.experience ?? '',
            }
          }),
        )
      })
      .then((items) => {
        if (active) {
          setVolunteerProfiles({ activityId: selectedId, items, error: '', loading: false })
        }
      })
      .catch((error) => {
        if (active) {
          setVolunteerProfiles({
            activityId: selectedId,
            items: [],
            error:
              error instanceof Error
                ? error.message
                : 'Applicant profiles could not be loaded.',
            loading: false,
          })
        }
      })
    return () => {
      active = false
    }
  }, [activitiesApi, selectedId])

  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle schedule>Timetable</PageTitle>
      </div>
      <div className="flex flex-col gap-4 px-6 py-6">
        <p className="text-sm font-semibold tracking-[0.14em] text-[#0F766E]">
          COORDINATOR WORKSPACE
        </p>

        <section aria-labelledby="activities-heading" className="rounded-xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="activities-heading"
              className="text-base font-semibold tracking-wide text-[#6B7280]"
            >
              YOUR ACTIVITIES
            </h2>
            <span className="rounded-full bg-[#F0FDFA] px-3 py-1 text-sm font-medium text-[#115E59]">
              {activities.length} activities
            </span>
          </div>
          {activityState.loading ? (
            <p role="status" className="mt-3 text-sm text-[#6B7280]">Loading activities…</p>
          ) : null}
          {activityState.error ? (
            <p role="alert" className="mt-3 text-sm text-red-700">{activityState.error}</p>
          ) : null}
          {!activityState.loading && !activityState.error && !activities.length ? (
            <p className="mt-3 text-sm text-[#6B7280]">No activities found for this organization.</p>
          ) : null}
          {activities.length ? (
            <>
              <label className="sr-only" htmlFor="activity-select">
                Select an activity
              </label>
              <select
                id="activity-select"
                value={selectedActivity?.id ?? ''}
                onChange={(event) => {
                  setSelectedId(event.target.value)
                  setShowAllVolunteers(false)
                }}
                className="mt-3 w-full rounded-xl border border-[#D1D5DB] bg-white px-4 py-4 text-base text-[#1F2937] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              >
                {activities.map((activity) => (
                  <option key={activity.id} value={activity.id}>
                    {activity.title}
                  </option>
                ))}
              </select>
              <p className="mt-3 flex items-center gap-2 text-sm text-[#6B7280]">
                <Users size={18} aria-hidden="true" />
                Capacity: {selectedActivity?.capacity} volunteers
              </p>
            </>
          ) : null}
        </section>

        {selectedActivity ? <section
          aria-labelledby="selected-event-heading"
          className="rounded-xl bg-white p-5 shadow-sm"
        >
          <p className="text-sm font-semibold tracking-[0.14em] text-[#0F766E]">
            SELECTED ACTIVITY
          </p>
          <h2
            id="selected-event-heading"
            className="mt-3 text-[28px] leading-9 font-bold text-[#1F2937]"
          >
            {selectedActivity.title}
          </h2>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-3 text-sm leading-5 text-[#6B7280]">
            <p className="flex items-center gap-2">
              <CalendarDays size={18} aria-hidden="true" />
              {selectedActivity.date}
            </p>
            <p className="flex items-center gap-2">
              <Clock3 size={18} aria-hidden="true" />
              {selectedActivity.time}
            </p>
            <p className="flex items-center gap-2">
              <MapPin size={18} aria-hidden="true" />
              {selectedActivity.place}
            </p>
          </div>
        </section> : null}

        {selectedActivity ? <section aria-labelledby="volunteers-heading" className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 id="volunteers-heading" className="text-xl font-semibold text-[#1F2937]">
              Volunteer profiles
            </h2>
            <span className="rounded-full bg-[#F0FDFA] px-3 py-1 text-sm font-medium text-[#115E59]">
              {volunteers.length}/{selectedActivity?.capacity}

            </span>
          </div>
          <p className="mt-1 text-sm text-[#6B7280]">Volunteers who applied for this activity</p>
          {volunteerProfilesError ? (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {volunteerProfilesError}
            </p>
          ) : null}
          {volunteerProfilesLoading ? (
            <p role="status" className="mt-3 text-sm text-[#6B7280]">
              Loading volunteer profiles…
            </p>
          ) : null}
          <ul className="mt-4 flex flex-col gap-3">
            {(showAllVolunteers
              ? selectedActivity.volunteers
              : selectedActivity.volunteers.slice(0, 3)
            ).map((volunteer) => (
              <li
                key={volunteer.id}
                className="rounded-xl bg-[#F3F4F6]"
              >
                <button
                  type="button"
                  onClick={() => setSelectedVolunteer(volunteer)}
                  aria-haspopup="dialog"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#F8F1EB] text-sm font-semibold text-[#9A5B3C]"
                  >
                    {volunteer.name
                      .split(' ')
                      .map((namePart) => namePart[0])
                      .join('')}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold text-[#1F2937]">{volunteer.name}</span>
                    <span className="text-xs leading-5 text-[#6B7280]">
                      Skills: {commaList(volunteer.skills) || 'NA'}
                    </span>
                    <span className="text-xs leading-5 text-[#6B7280]">
                      Languages: {commaList(volunteer.languages) || 'NA'}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {selectedActivity.volunteers.length > 3 ? (
            <button
              type="button"
              onClick={() => setShowAllVolunteers((showingAll) => !showingAll)}
              aria-expanded={showAllVolunteers}
              className="mt-3 rounded-lg px-2 py-1 text-sm font-semibold text-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              {showAllVolunteers ? 'See less' : 'See more'}
            </button>
          ) : null}
          {!volunteerProfilesLoading && !volunteerProfilesError && !volunteers.length ? (
            <p className="mt-3 text-sm text-[#6B7280]">No volunteer profiles found.</p>
          ) : null}
        </section> : null}

        {selectedVolunteer ? (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedVolunteer(null)
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="volunteer-details-heading"
              className="max-h-[90vh] w-full max-w-[402px] overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-20 shrink-0 items-center justify-center rounded-full bg-[#F8F1EB] text-xl font-semibold text-[#9A5B3C]"
                  >
                    {selectedVolunteer.name
                      .split(' ')
                      .map((namePart) => namePart[0])
                      .join('')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-[#6B7280]">Name</p>
                  <h3
                    id="volunteer-details-heading"
                    className="break-words text-[28px] leading-[34px] font-bold text-[#1F2937]"
                  >
                    {selectedVolunteer.name}
                  </h3>
                    {selectedVolunteer.memberSince ? (
                      <p className="text-sm text-[#0F766E]">
                        Member since {selectedVolunteer.memberSince}
                      </p>
                    ) : (
                      <p className="text-sm text-[#6B7280]">{selectedVolunteer.role}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVolunteer(null)}
                  aria-label="Close volunteer details"
                  className="shrink-0 rounded-full px-3 py-1 text-sm text-[#6B7280]"
                >
                  Close
                </button>
              </div>
              <section className="mt-5 flex flex-col gap-5 rounded-xl bg-[#F9FAFB] p-5 shadow-sm">
                {[
                  ['Preferred districts', selectedVolunteer.districts],
                  ['Skills', selectedVolunteer.skills],
                  ['Languages', selectedVolunteer.languages],
                  ['Causes of interest', selectedVolunteer.causes],
                  ['Preferred weekdays', selectedVolunteer.days],
                  ['Preferred timeslot', selectedVolunteer.timeOfDay],
                  ['About me', selectedVolunteer.about],
                  ['Volunteering experience', selectedVolunteer.experience],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1.5">
                    <h4 className="text-lg leading-[22px] font-semibold text-[#1F2937]">
                      {label}
                    </h4>
                    {label === 'Causes of interest' && listItems(value).length ? (
                      <div className="flex flex-wrap gap-2">
                        {listItems(value).map((cause) => (
                          <span
                            key={cause}
                            className="rounded-full bg-[#F8F1EB] px-3 py-0.5 text-sm leading-5 text-[#9A5B3C]"
                          >
                            {cause}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-base leading-[22px] text-[#374151]">
                        {dottedList(value) || 'Not provided'}
                      </p>
                    )}
                  </div>
                ))}
              </section>
            </section>
          </div>
        ) : null}

        {selectedActivity ? <Calendar activity={selectedActivity} activities={activities} /> : null}
      </div>
    </>
  )
}
