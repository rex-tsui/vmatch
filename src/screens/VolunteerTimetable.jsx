import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/useAuth.js'
import { PageTitle } from '../components/PageTitle.jsx'
import { Description } from '../components/Section.jsx'
import { DateBadge, ShiftCount } from '../components/ShiftCard.jsx'
import { createActivityStore } from '../lib/activityStore.js'
import { createShiftAssignmentStore } from '../lib/shiftAssignments.js'
import { Link } from 'react-router-dom'
import { VolunteerCalendar } from './VolunteerCalendar.jsx'

function formatDate(date) {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T12:00:00`))
}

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

function assignedTime(assignment) {
  if (assignment.time) return assignment.time
  if (assignment.startTime && assignment.endTime) {
    return formatTimeRange(assignment.startTime, assignment.endTime)
  }
  return 'Time not set'
}

export function VolunteerTimetable() {
  const { session } = useAuth()
  const assignmentStore = useMemo(() => createShiftAssignmentStore(), [])
  const activityStore = useMemo(() => createActivityStore(), [])
  const [state, setState] = useState({ assignments: [], error: '', loading: true })
  const [activityState, setActivityState] = useState({ items: [], error: '', loading: true })

  useEffect(() => {
    let active = true
    assignmentStore
      .listForVolunteer(session?.id)
      .then((assignments) => {
        if (active) setState({ assignments, error: '', loading: false })
      })
      .catch((error) => {
        if (active) {
          setState({
            assignments: [],
            error: error instanceof Error ? error.message : 'Assigned shifts could not be loaded.',
            loading: false,
          })
        }
      })
    return () => {
      active = false
    }
  }, [assignmentStore, session?.id])

  useEffect(() => {
    let active = true
    activityStore
      .listPublished()
      .then((items) => {
        if (active) setActivityState({ items, error: '', loading: false })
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
  }, [activityStore])

  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle schedule>Timetable</PageTitle>
      </div>
      <div className="flex flex-col gap-4 px-6 py-6">
        <Description>See the shifts assigned to you.</Description>
        <ShiftCount count={state.assignments.length} />
        {state.loading ? (
          <p role="status" className="text-sm text-[#6B7280]">
            Loading your assigned shifts…
          </p>
        ) : null}
        {state.error ? (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
        {activityState.error ? (
          <p role="alert" className="text-sm text-red-700">
            {activityState.error}
          </p>
        ) : null}
        {!state.loading && !state.error ? (
          <>
            <section aria-label="Your assigned activities" className="flex flex-col gap-3">
              {state.assignments.map((assignment) => {
                const activity = activityState.items.find(
                  (item) => item.id === assignment.activityId,
                )
                const date = new Date(`${assignment.date}T12:00:00`)
                const ActivityWrapper = activity ? Link : 'article'
                const activityLinkProps = activity
                  ? {
                      to: `/volunteer/activities/${assignment.activityId}`,
                      state: { from: '/volunteer/timetable' },
                    }
                  : {}
                return (
                  <ActivityWrapper
                    key={assignment.id}
                    {...activityLinkProps}
                    className="flex items-center gap-3.5 rounded-xl bg-white p-3.5 shadow-sm"
                  >
                    <DateBadge
                      day={date.getDate()}
                      month={new Intl.DateTimeFormat('en', { month: 'short' }).format(date)}
                    />
                    <div className="min-w-0">
                      <h3 className="text-lg leading-[22px] font-semibold text-[#1F2937]">
                        {activity?.title ?? 'Assigned shift'}
                      </h3>
                      <p className="mt-1 text-sm text-[#6B7280]">{formatDate(assignment.date)}</p>
                      <p className="mt-1 text-sm text-[#6B7280]">{assignedTime(assignment)}</p>
                      {assignment.repeatUntil ? (
                        <p className="mt-1 text-sm text-[#6B7280]">
                          Weekly through {formatDate(assignment.repeatUntil)}
                        </p>
                      ) : null}
                      {activity?.place ? (
                        <p className="mt-1 text-sm text-[#6B7280]">{activity.place}</p>
                      ) : null}
                      {assignment.remarks ? (
                        <p className="mt-1 text-sm text-[#6B7280]">
                          Remarks: {assignment.remarks}
                        </p>
                      ) : null}
                    </div>
                  </ActivityWrapper>
                )
              })}
            </section>
            <VolunteerCalendar assignments={state.assignments} activities={activityState.items} />
          </>
        ) : null}
      </div>
    </>
  )
}
