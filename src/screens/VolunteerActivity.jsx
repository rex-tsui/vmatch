import { ArrowLeft } from 'lucide-react'
import { eachDayOfInterval, format, parseISO } from 'date-fns'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { ActivitySchedule } from '../components/ActivityCard.jsx'
import { SectionHeading } from '../components/Section.jsx'
import { formatTimeValue } from '../lib/activityFormat.js'

export function VolunteerActivity() {
  const { activityId } = useParams()
  const { session, activities: activitiesApi } = useAuth()
  const [activity, setActivity] = useState(null)
  const [applied, setApplied] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [showApplyDialog, setShowApplyDialog] = useState(false)
  const [dateChoices, setDateChoices] = useState([])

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
    if (!session?.id || !activitiesApi?.hasApplied) return undefined
    let active = true
    void Promise.resolve(activitiesApi.hasApplied(activityId, session.id)).then((value) => {
      if (active) setApplied(value)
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
        joining: true,
      })),
    )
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
      for (const choice of dateChoices) {
        if (
          choice.joining &&
          (!choice.startTime || !choice.endTime || choice.endTime <= choice.startTime)
        ) {
          throw new Error('Choose a valid start and end time for each date you are joining.')
        }
      }
      await activitiesApi.apply(activityId, session, dateChoices)
      setApplied(true)
      setShowApplyDialog(false)
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  const photo = activity?.photo ?? null

  return (
    <>
      <div className="flex items-center gap-2 bg-white px-6 pt-2 pb-6">
        <Link to="/volunteer/activities" className="text-[#374151]" aria-label="Back to Open activities">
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
              Open for applications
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
        </div>
      ) : null}
      {showApplyDialog ? (
        <div className="modal modal-open modal-bottom sm:modal-middle" role="dialog" aria-modal="true" aria-labelledby="apply-dialog-title">
          <div className="modal-box flex max-h-[85vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-2xl bg-white sm:rounded-2xl">
            <div>
              <h2 id="apply-dialog-title" className="font-display text-xl font-bold text-[#1F2937]">
                Apply to this activity
              </h2>
              <p className="mt-1 text-sm text-[#6B7280]">Choose when you can join.</p>
            </div>
            <form className="flex flex-col gap-4" onSubmit={onApply}>
              {dateChoices.map((choice) => {
                const dateLabel = format(parseISO(choice.date), 'EEEE, d MMM yyyy')
                return (
                  <section key={choice.date} className="flex flex-col gap-3 rounded-xl bg-[#F9FAFB] p-3.5">
                    <h3 className="font-semibold text-[#1F2937]">{dateLabel}</h3>
                    <label className="form-control gap-1 text-sm font-medium text-[#374151]">
                      Start time
                      <input
                        type="time"
                        className="input input-bordered w-full bg-white"
                        aria-label={`${dateLabel} start time`}
                        value={choice.startTime ?? ''}
                        disabled={!choice.joining || pending}
                        required={choice.joining}
                        onChange={(event) =>
                          updateDateChoice(choice.date, { startTime: event.target.value })
                        }
                      />
                    </label>
                    <label className="form-control gap-1 text-sm font-medium text-[#374151]">
                      End time
                      <input
                        type="time"
                        className="input input-bordered w-full bg-white"
                        aria-label={`${dateLabel} end time`}
                        value={choice.endTime ?? ''}
                        disabled={!choice.joining || pending}
                        required={choice.joining}
                        onChange={(event) =>
                          updateDateChoice(choice.date, { endTime: event.target.value })
                        }
                      />
                    </label>
                    <label className="flex items-center gap-2 text-sm text-[#374151]">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-primary"
                        aria-label={`Not joining ${dateLabel}`}
                        checked={!choice.joining}
                        disabled={pending}
                        onChange={(event) =>
                          updateDateChoice(choice.date, { joining: !event.target.checked })
                        }
                      />
                      Not joining
                    </label>
                  </section>
                )
              })}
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
