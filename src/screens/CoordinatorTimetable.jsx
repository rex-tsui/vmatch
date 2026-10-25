import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Users } from 'lucide-react'
import { useAuth } from '../auth/useAuth.js'
import { PageTitle } from '../components/PageTitle.jsx'
import { coordinatorActivities, weekdays } from '../lib/timetable.js'
import { createShiftAssignmentStore } from '../lib/shiftAssignments.js'
import { createVolunteerStore } from '../lib/volunteers.js'
import { useLocation, useNavigate } from 'react-router-dom'
const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const hours = Math.floor(index / 2)
  const minutes = index % 2 === 0 ? '00' : '30'
  return `${String(hours).padStart(2, '0')}:${minutes}`
})

function formatTimeOption(value) {
  const [hours, minutes] = value.split(':').map(Number)
  const suffix = hours < 12 ? 'AM' : 'PM'
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`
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
  const [shiftStartTime, setShiftStartTime] = useState('09:00')
  const [shiftEndTime, setShiftEndTime] = useState('10:00')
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
    setShiftDialogMode('add')
    setEditingShiftId('')
    setFormActivityId(activity.id)
    setMonthView({ activityId: activity.id, month: new Date(`${date}T12:00:00`) })
    setSelectedDate(date)
    setShiftDate(date)
    setShiftStartTime('09:00')
    setShiftEndTime('10:00')
    setShiftRepeats(false)
    setRepeatUntil(addDays(date, 7))
    setRemarks('')
    setShiftVolunteerId(activity.volunteers[0]?.id ?? '')
    setFormError('')
    setAddShiftOpen(true)
  }

  function openEditShift(shift) {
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
    setShiftStartTime(assignment?.startTime ?? shift.startTime ?? '09:00')
    setShiftEndTime(assignment?.endTime ?? shift.endTime ?? '10:00')
    setShiftRepeats(Boolean(assignment?.repeatUntil))
    setRepeatUntil(assignment?.repeatUntil ?? addDays(shift.date, 7))
    setRemarks(assignment?.remarks ?? shift.remarks ?? '')
    setShiftVolunteerId(assignment?.volunteerId ?? shift.volunteerId ?? '')
    setFormError('')
    setAddShiftOpen(true)
  }

  async function addShift(event) {
    event.preventDefault()
    if (!shiftDate || !shiftStartTime || !shiftEndTime || !shiftVolunteerId) {
      setFormError('Choose a volunteer, date, and time.')
      return
    }
    if (shiftEndTime <= shiftStartTime) {
      setFormError('End time must be after start time.')
      return
    }
    if (shiftRepeats && (!repeatUntil || repeatUntil < shiftDate)) {
      setFormError('Choose an end date on or after the first shift date.')
      return
    }
    const newDates = []
    const start = new Date(`${shiftDate}T12:00:00`)
    const end = shiftRepeats ? new Date(`${repeatUntil}T12:00:00`) : start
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
      repeatUntil: shiftRepeats ? repeatUntil : null,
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
        {monthLabel}
      </h2>
      <div className="mt-4 flex items-center gap-2">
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
                        title={shift.activityTitle}
                        className="truncate rounded-md bg-[#F8F1EB] px-1 py-1 text-[10px] font-medium leading-none text-[#9A5B3C]"
                      >
                        {shift.time.split('–')[0].trim()}
                      </span>
                    ) : (
                      <button
                        key={shift.id}
                        type="button"
                        title={`${shift.activityTitle} · ${shift.time}`}
                        aria-label={`${shift.time}, ${shift.activityTitle}`}
                        onClick={() => setDetailsDate(key)}
                        className="w-full truncate rounded-md bg-[#F8F1EB] px-1 py-1 text-left text-[10px] font-medium leading-none text-[#9A5B3C]"
                      >
                        {shift.time.split('–')[0].trim()}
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
                  aria-label={`Add shift on ${new Intl.DateTimeFormat('en', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  }).format(day)}`}
                  onClick={() => openAddShift(key)}
                  className="absolute inset-0"
                />
                <span className="pointer-events-none relative z-10 p-1.5 text-sm font-medium text-[#1F2937]">
                  {day.getDate()}
                </span>
                <span className="relative z-10 flex w-full flex-col gap-1 px-1.5 pb-1.5">
                  {shifts.map((shift) => (
                    <button
                      key={shift.id}
                      type="button"
                      title={`${shift.activityTitle} · ${shift.time}`}
                      aria-label={`Edit shift: ${shift.time}, ${shift.activityTitle}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        openEditShift(shift)
                      }}
                      className="w-full truncate rounded-md bg-[#F8F1EB] px-1 py-1 text-left text-[10px] font-medium leading-none text-[#9A5B3C]"
                    >
                      {shift.time.split('–')[0].trim()}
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
                  onChange={(event) => setShiftVolunteerId(event.target.value)}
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
              <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                Date
                <input
                  type="date"
                  required
                  value={shiftDate}
                  onChange={(event) => {
                    const nextDate = event.target.value
                    setShiftDate(nextDate)
                    if (nextDate) {
                      setMonthView({
                        activityId: activity.id,
                        month: new Date(`${nextDate}T12:00:00`),
                      })
                    }
                    if (shiftRepeats && nextDate) {
                      setRepeatUntil(addDays(nextDate, 7))
                    }
                  }}
                  className="rounded-xl border border-[#D1D5DB] px-3 py-2.5 text-sm font-normal text-[#1F2937]"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                Start time
                <select
                  required
                  value={shiftStartTime}
                  onChange={(event) => {
                    const nextStart = event.target.value
                    setShiftStartTime(nextStart)
                    if (shiftEndTime <= nextStart) {
                      setShiftEndTime(
                        TIME_OPTIONS.find((option) => option > nextStart) ?? '',
                      )
                    }
                  }}
                  className="rounded-xl border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm font-normal text-[#1F2937]"
                >
                  {TIME_OPTIONS.slice(0, -1).map((time) => (
                    <option key={time} value={time}>
                      {formatTimeOption(time)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                End time
                <select
                  required
                  value={shiftEndTime}
                  onChange={(event) => setShiftEndTime(event.target.value)}
                  className="rounded-xl border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm font-normal text-[#1F2937]"
                >
                  {TIME_OPTIONS.filter((time) => time > shiftStartTime).map((time) => (
                    <option key={time} value={time}>
                      {formatTimeOption(time)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm text-[#374151]">
                <input
                  type="checkbox"
                  checked={shiftRepeats}
                  onChange={(event) => {
                    setShiftRepeats(event.target.checked)
                    if (event.target.checked && shiftDate) {
                      setRepeatUntil(addDays(shiftDate, 7))
                    }
                  }}
                  className="size-4 accent-[#0F766E]"
                />
                Repeat weekly
              </label>
              {shiftRepeats ? (
                <label className="flex flex-col gap-1 text-sm font-medium text-[#374151]">
                  Repeat until
                  <input
                    type="date"
                    required
                    min={shiftDate}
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
                  <h4 className="font-semibold text-[#1F2937]">{shift.activityTitle}</h4>
                  <p className="mt-1 text-sm text-[#6B7280]">{shift.time}</p>
                  {shift.place ? (
                    <p className="mt-1 text-sm text-[#6B7280]">{shift.place}</p>
                  ) : null}
                  {shift.volunteer ? (
                    <p className="mt-1 text-sm text-[#6B7280]">
                      {shift.volunteer.name} · {shift.volunteer.role}
                    </p>
                  ) : shift.volunteers?.length ? (
                    <p className="mt-1 text-sm text-[#6B7280]">
                      Volunteers: {shift.volunteers.map((volunteer) => volunteer.name).join(', ')}
                    </p>
                  ) : null}
                  {shift.remarks ? (
                    <p className="mt-2 text-sm text-[#1F2937]">Remarks: {shift.remarks}</p>
                  ) : null}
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
  const [selectedId, setSelectedId] = useState(coordinatorActivities[0].id)
  const volunteerStore = useMemo(() => createVolunteerStore(), [])
  const [volunteers, setVolunteers] = useState([])
  const [volunteerProfiles, setVolunteerProfiles] = useState({
    error: '',
    loading: true,
  })
  const activities = useMemo(
    () => coordinatorActivities.map((activity) => ({ ...activity, volunteers })),
    [volunteers],
  )
  const selectedActivity = activities.find((activity) => activity.id === selectedId)

  useEffect(() => {
    let active = true
    volunteerStore
      .list()
      .then((items) => {
        if (active) {
          setVolunteers(items)
          setVolunteerProfiles({ error: '', loading: false })
        }
      })
      .catch((error) => {
        if (active) {
          setVolunteerProfiles({
            error:
              error instanceof Error
                ? error.message
                : 'Volunteer profiles could not be loaded.',
            loading: false,
          })
        }
      })
    return () => {
      active = false
    }
  }, [volunteerStore])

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
              {activities.length} active
            </span>
          </div>
          <label className="sr-only" htmlFor="activity-select">
            Select an activity
          </label>
          <select
            id="activity-select"
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            className="mt-3 w-full rounded-xl border border-[#D1D5DB] bg-white px-4 py-4 text-base text-[#1F2937] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
          >
            {activities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {activity.month} {activity.day} — {activity.title}
              </option>
            ))}
          </select>
          <p className="mt-3 flex items-center gap-2 text-sm text-[#6B7280]">
            <Users size={18} aria-hidden="true" />
            {selectedActivity.spotsFilled} of {selectedActivity.capacity} spots filled
          </p>
        </section>

        <section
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
        </section>

        <section aria-labelledby="volunteers-heading" className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 id="volunteers-heading" className="text-xl font-semibold text-[#1F2937]">
              Volunteer profiles
            </h2>
            <span className="rounded-full bg-[#F0FDFA] px-3 py-1 text-sm font-medium text-[#115E59]">
              {volunteers.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#6B7280]">Profiles with the volunteer role</p>
          {volunteerProfiles.error ? (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {volunteerProfiles.error}
            </p>
          ) : null}
          {volunteerProfiles.loading ? (
            <p role="status" className="mt-3 text-sm text-[#6B7280]">
              Loading volunteer profiles…
            </p>
          ) : null}
          <ul className="mt-4 flex flex-col gap-3">
            {selectedActivity.volunteers.map((volunteer) => (
              <li
                key={volunteer.id}
                className="flex items-center gap-3 rounded-xl bg-[#F3F4F6] px-3 py-3"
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
                  <span className="text-sm text-[#6B7280]">{volunteer.role}</span>
                </span>
              </li>
            ))}
          </ul>
          {!volunteerProfiles.loading && !volunteerProfiles.error && !volunteers.length ? (
            <p className="mt-3 text-sm text-[#6B7280]">No volunteer profiles found.</p>
          ) : null}
        </section>

        <Calendar activity={selectedActivity} activities={activities} />
      </div>
    </>
  )
}
