import { ArrowLeft } from 'lucide-react'
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  getDaysInMonth,
  isAfter,
  isBefore,
  isWithinInterval,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { ActivitySchedule } from '../components/ActivityCard.jsx'
import { SectionHeading } from '../components/Section.jsx'
import { formatTimeValue } from '../lib/activityFormat.js'
import { formatAnswer, summaryLabels } from '../lib/feedbackFields.js'

const activityStatusLabels = {
  open: 'Open for applications',
  registration_closed: 'Registration closed',
  in_progress: 'In progress',
  completed: 'Completed',
}

export function VolunteerActivity() {
  const { activityId } = useParams()
  const location = useLocation()
  const backPath = location.state?.from ?? '/volunteer/activities'
  const { session, activities: activitiesApi, feedback: feedbackApi } = useAuth()
  const [activity, setActivity] = useState(null)
  const [feedbackState, setFeedbackState] = useState({ activityId: '', loading: true, records: [], error: '' })
  const [applied, setApplied] = useState(false)
  const [myApplications, setMyApplications] = useState(null)
  const [applicationsError, setApplicationsError] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [showApplyDialog, setShowApplyDialog] = useState(false)
  const [dateChoices, setDateChoices] = useState([])
  const [visibleMonth, setVisibleMonth] = useState(null)
  const [focusedDate, setFocusedDate] = useState('')

  useEffect(() => {
    let active = true
    void Promise.resolve(activitiesApi.getPublishedById(activityId))
      .then((row) => {
        if (!active) return
        if (!row) {
          setError('Activity not found.')
          return
        }
        setActivity(row)
      })
      .catch((caught) => {
        if (active) setError(caught.message)
      })
    return () => {
      active = false
    }
  }, [activitiesApi, activityId])

  useEffect(() => {
    if (activity?.statusName !== 'completed') return undefined
    const currentActivityId = activity.id
    let active = true
    void feedbackApi.list(session)
      .then((records) => {
        if (active) {
          setFeedbackState({
            activityId: currentActivityId,
            loading: false,
            records: records.filter((record) => record.activity_id === currentActivityId),
            error: '',
          })
        }
      })
      .catch((caught) => {
        if (active) {
          setFeedbackState({
            activityId: currentActivityId,
            loading: false,
            records: [],
            error: caught.message,
          })
        }
      })
    return () => {
      active = false
    }
  }, [activity?.id, activity?.statusName, feedbackApi, session])

  useEffect(() => {
    if (!session?.id || !activitiesApi?.hasApplied) return undefined
    let active = true
    void Promise.resolve(activitiesApi.hasApplied(activityId, session.id)).then((value) => {
      if (active) setApplied(value)
    })
    return () => {
      active = false
    }
  }, [activitiesApi, activityId, session?.id])

  useEffect(() => {
    if (!session?.id || !activitiesApi?.listMyApplications) return undefined
    let active = true
    void Promise.resolve(activitiesApi.listMyApplications(activityId, session.id))
      .then((rows) => {
        if (active) setMyApplications(rows)
      })
      .catch((caught) => {
        if (active) setApplicationsError(caught.message)
      })
    return () => {
      active = false
    }
  }, [activitiesApi, activityId, session?.id])

  function openApplyDialog() {
    setError('')
    const start = parseISO(String(activity.startDate).slice(0, 10))
    const end = parseISO(String(activity.endDate || activity.startDate).slice(0, 10))
    setDateChoices(
      eachDayOfInterval({ start, end }).map((date) => ({
        date: format(date, 'yyyy-MM-dd'),
        startTime: formatTimeValue(activity.startTime),
        endTime: formatTimeValue(activity.endTime),
        joining: false,
      })),
    )
    setVisibleMonth(startOfMonth(start))
    setFocusedDate('')
    setShowApplyDialog(true)
  }

  function updateDateChoice(date, updates) {
    setDateChoices((current) =>
      current.map((choice) => (choice.date === date ? { ...choice, ...updates } : choice)),
    )
  }

  async function onApply(event) {
    event.preventDefault()
    if (applied || pending) return
    setError('')
    setPending(true)
    try {
      if (!dateChoices.some((choice) => choice.joining)) {
        throw new Error('Choose at least one date to join.')
      }
      const selectedDates = dateChoices.filter((choice) => choice.joining)
      for (const choice of selectedDates) {
        if (!choice.startTime || !choice.endTime || choice.endTime <= choice.startTime) {
          throw new Error('Choose a valid start and end time for each date you are joining.')
        }
      }
      await activitiesApi.apply(activityId, session, selectedDates)
      setApplied(true)
      if (activitiesApi?.listMyApplications) {
        const rows = await activitiesApi.listMyApplications(activityId, session?.id)
        setMyApplications(rows)
      }
      setShowApplyDialog(false)
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  const photo = activity?.photo ?? null
  const activityStart = activity
    ? parseISO(String(activity.startDate).slice(0, 10))
    : null
  const activityEnd = activity
    ? parseISO(String(activity.endDate || activity.startDate).slice(0, 10))
    : null
  const focusedChoice = dateChoices.find(
    (choice) => choice.date === focusedDate && choice.joining,
  )
  const activityFeedback = feedbackState.activityId === activity?.id
    ? feedbackState
    : { loading: true, records: [], error: '' }
  const previousMonthDisabled =
    !visibleMonth ||
    !activityStart ||
    isBefore(endOfMonth(subMonths(visibleMonth, 1)), activityStart)
  const nextMonthDisabled =
    !visibleMonth ||
    !activityEnd ||
    isAfter(startOfMonth(addMonths(visibleMonth, 1)), activityEnd)
  const calendarOffset = visibleMonth ? getDay(startOfMonth(visibleMonth)) : 0
  const calendarSlots = visibleMonth
    ? Array.from(
        { length: calendarOffset + getDaysInMonth(visibleMonth) },
        (_, index) =>
          index < calendarOffset
            ? null
            : addDays(startOfMonth(visibleMonth), index - calendarOffset),
      )
    : []

  function toggleDate(date) {
    const dateKey = format(date, 'yyyy-MM-dd')
    const choice = dateChoices.find((item) => item.date === dateKey)
    if (!choice || pending) return
    if (choice.joining) {
      setFocusedDate(dateKey)
      return
    }
    updateDateChoice(dateKey, { joining: true })
    setFocusedDate(dateKey)
    setError('')
  }

  function removeFocusedDate() {
    if (!focusedChoice) return
    updateDateChoice(focusedChoice.date, { joining: false })
    setFocusedDate('')
    setError('')
  }

  return (
    <>
      <div className="flex items-center gap-2 bg-white px-6 pt-2 pb-6">
        <Link
          to={backPath}
          className="text-[#374151]"
          aria-label={backPath === '/volunteer/timetable' ? 'Back to timetable' : 'Back to Open activities'}
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-display text-lg font-semibold text-[#1F2937]">Activity</h1>
      </div>
      {error && !activity ? <p className="px-6 py-6 text-sm text-red-600">{error}</p> : null}
      {!activity && !error ? <p className="px-6 py-6 text-sm text-[#6B7280]">Loading…</p> : null}
      {activity ? (
        <div className="flex flex-col gap-5 px-6 py-6">
          {photo ? (
            <img src={photo} alt="" className="h-44 w-full rounded-xl object-cover" width="354" height="176" />
          ) : (
            <div className="flex h-44 w-full items-center justify-center rounded-xl bg-[#E5E7EB] text-sm text-[#6B7280]">
              No photo
            </div>
          )}
          <div className="flex flex-col gap-2">
            <span className="badge badge-primary badge-outline w-fit border-0 bg-[#F0FDFA] text-sm font-semibold text-[#115E59]">
              {activityStatusLabels[activity.statusName] ?? 'Status unavailable'}
            </span>
            <h2 className="font-display text-2xl font-bold text-[#1F2937]">{activity.title}</h2>
            <p className="text-sm text-[#6B7280]">By {activity.organisation}</p>
          </div>
          <div className="card bg-white shadow-sm">
            <div className="card-body gap-4 p-3.5">
              <div>
                <SectionHeading>District &amp; venue</SectionHeading>
                <p className="mt-1.5 text-sm leading-5 text-[#374151]">
                  {activity.district} · {activity.place}
                </p>
              </div>
              <div>
                <SectionHeading>Date &amp; time</SectionHeading>
                <div className="mt-2">
                  <ActivitySchedule activity={activity} />
                </div>
              </div>
              <div>
                <SectionHeading>Volunteer duties &amp; requirements</SectionHeading>
                <p className="mt-1.5 text-sm leading-5 text-[#374151]">{activity.description}</p>
              </div>
              <div>
                <SectionHeading>My applications</SectionHeading>
                {myApplications === null && !applicationsError ? (
                  <p className="mt-1.5 text-sm text-[#6B7280]">Loading applications…</p>
                ) : applicationsError ? (
                  <p role="alert" className="mt-1.5 text-sm text-red-600">
                    {applicationsError}
                  </p>
                ) : myApplications.length ? (
                  <div className="mt-2 flex flex-col gap-2">
                    {myApplications.map((application) => (
                      <article
                        key={application.id ?? application.date}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#F9FAFB] p-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1F2937]">
                            {format(parseISO(application.date), 'EEE, d MMM yyyy')}
                          </p>
                          <p className="text-sm text-[#6B7280]">
                            {application.startTime && application.endTime
                              ? `${formatTimeValue(application.startTime)}–${formatTimeValue(application.endTime)}`
                              : 'Time not set'}
                          </p>
                        </div>
                        <span className="badge border-0 bg-[#DBEAFE] text-[#1D4ED8]">
                          applied
                        </span>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm text-[#6B7280]">No applications yet.</p>
                )}
              </div>
              <div>
                <SectionHeading>Volunteer places</SectionHeading>
                <p className="mt-1.5 text-sm leading-5 text-[#374151]">{activity.capacity} places</p>
              </div>
            </div>
          </div>
          {error && !showApplyDialog ? <p className="text-sm text-red-600">{error}</p> : null}
          <button
            type="button"
            className={`btn btn-primary w-full ${applied ? 'btn-disabled' : ''}`}
            disabled={applied || pending}
            onClick={openApplyDialog}
          >
            {applied ? 'Applied' : 'Apply'}
          </button>
          {activity.statusName === 'completed' ? (
            <section className="card bg-white shadow-sm">
              <div className="card-body gap-4 p-3.5">
                <SectionHeading>Feedback</SectionHeading>
                {activityFeedback.loading ? (
                  <p role="status" className="text-sm text-[#6B7280]">Loading feedback…</p>
                ) : activityFeedback.error ? (
                  <p role="alert" className="text-sm text-red-600">{activityFeedback.error}</p>
                ) : activityFeedback.records.length ? (
                  activityFeedback.records.map((record) => (
                    <dl key={record.submission_reference} className="flex flex-col gap-3">
                      {Object.entries(summaryLabels).map(([field, label]) => (
                        <div key={field}>
                          <dt className="text-xs font-semibold text-[#6B7280]">{label}</dt>
                          <dd className="mt-1 text-sm text-[#374151]">
                            {formatAnswer(field, record[field])}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ))
                ) : (
                  <p className="text-sm text-[#6B7280]">No Feedback yet</p>
                )}
                <Link
                  className="btn btn-primary w-full"
                  to={`/volunteer/feedback?activity_id=${encodeURIComponent(activity.id)}${activityFeedback.records[0] ? `&edit=${encodeURIComponent(activityFeedback.records[0].submission_reference)}` : ''}`}
                >
                  {activityFeedback.records[0] ? 'Edit feedback' : 'Leave feedback'}
                </Link>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
      {showApplyDialog ? (
        <div className="modal modal-open modal-bottom sm:modal-middle" role="dialog" aria-modal="true" aria-labelledby="apply-dialog-title">
          <div className="modal-box flex max-h-[85vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-2xl bg-white sm:rounded-2xl">
            <div>
              <h2 id="apply-dialog-title" className="font-display text-xl font-bold text-[#1F2937]">
                Apply to this activity
              </h2>
              <p className="mt-1 text-sm text-[#6B7280]">Choose the dates you can join.</p>
            </div>
            <form className="flex flex-col gap-4" onSubmit={onApply}>
              <section className="flex flex-col gap-3 rounded-xl bg-[#F9FAFB] p-3.5" aria-label="Select activity dates">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label="Previous month"
                    disabled={previousMonthDisabled || pending}
                    onClick={() => setVisibleMonth((month) => subMonths(month, 1))}
                  >
                    ‹
                  </button>
                  <h3 className="font-semibold text-[#1F2937]">
                    {visibleMonth ? format(visibleMonth, 'MMMM yyyy') : ''}
                  </h3>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label="Next month"
                    disabled={nextMonthDisabled || pending}
                    onClick={() => setVisibleMonth((month) => addMonths(month, 1))}
                  >
                    ›
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[#6B7280]">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <span key={day} aria-hidden="true">{day}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {calendarSlots.map((date, index) => {
                    if (!date) {
                      return <span key={`empty-${index}`} aria-hidden="true" />
                    }
                    const dateKey = format(date, 'yyyy-MM-dd')
                    const available =
                      activityStart &&
                      activityEnd &&
                      isWithinInterval(date, { start: activityStart, end: activityEnd })
                    const selected = dateChoices.some(
                      (choice) => choice.date === dateKey && choice.joining,
                    )
                    const focused = focusedDate === dateKey
                    const dateLabel = format(date, 'EEEE, d MMM yyyy')
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        className={`btn btn-sm aspect-square min-h-0 p-0 ${
                          selected
                            ? 'bg-[#0F766E] text-white'
                            : 'border-0 bg-white text-[#374151]'
                        } ${focused ? 'ring-2 ring-[#115E59] ring-offset-1' : ''}`}
                        aria-label={dateLabel}
                        aria-pressed={selected}
                        disabled={!available || pending}
                        onClick={() => toggleDate(date)}
                      >
                        {format(date, 'd')}
                      </button>
                    )
                  })}
                </div>
                <p className="text-center text-xs text-[#6B7280]">
                  {dateChoices.filter((choice) => choice.joining).length} date
                  {dateChoices.filter((choice) => choice.joining).length === 1 ? '' : 's'} selected
                </p>
              </section>
              {focusedChoice ? (
                <section className="flex flex-col gap-3 rounded-xl bg-[#F9FAFB] p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-semibold text-[#1F2937]">
                      {format(parseISO(focusedChoice.date), 'EEEE, d MMM yyyy')}
                    </h3>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm text-red-600"
                      disabled={pending}
                      onClick={removeFocusedDate}
                    >
                      Remove date
                    </button>
                  </div>
                  <label className="form-control gap-1 text-sm font-medium text-[#374151]">
                    Preferred Start time
                    <input
                      type="time"
                      className="input input-bordered w-full bg-white"
                      aria-label={`${format(parseISO(focusedChoice.date), 'EEEE, d MMM yyyy')} Preferred Start time`}
                      value={focusedChoice.startTime ?? ''}
                      disabled={pending}
                      required
                      onChange={(event) =>
                        updateDateChoice(focusedChoice.date, { startTime: event.target.value })
                      }
                    />
                  </label>
                  <label className="form-control gap-1 text-sm font-medium text-[#374151]">
                    Preferred End time
                    <input
                      type="time"
                      className="input input-bordered w-full bg-white"
                      aria-label={`${format(parseISO(focusedChoice.date), 'EEEE, d MMM yyyy')} Preferred End time`}
                      value={focusedChoice.endTime ?? ''}
                      disabled={pending}
                      required
                      onChange={(event) =>
                        updateDateChoice(focusedChoice.date, { endTime: event.target.value })
                      }
                    />
                  </label>
                </section>
              ) : null}
              {error ? <p className="text-sm text-red-600">{error}</p> : null}
              <div className="flex gap-3">
                <button
                  type="button"
                  className="btn flex-1 border border-[#D1D5DB] bg-white text-[#374151]"
                  disabled={pending}
                  onClick={() => {
                    setShowApplyDialog(false)
                    setError('')
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1" disabled={pending}>
                  {pending ? 'Applying…' : 'Submit application'}
                </button>
              </div>
            </form>
          </div>
          <button
            type="button"
            className="modal-backdrop"
            aria-label="Close application dialog"
            disabled={pending}
            onClick={() => {
              setShowApplyDialog(false)
              setError('')
            }}
          />
        </div>
      ) : null}
    </>
  )
}
