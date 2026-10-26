import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { ActivitySchedule } from '../components/ActivityCard.jsx'
import { SectionHeading } from '../components/Section.jsx'

export function VolunteerActivity() {
  const { activityId } = useParams()
  const { session, activities: activitiesApi } = useAuth()
  const [activity, setActivity] = useState(null)
  const [applied, setApplied] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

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

  async function onApply() {
    if (applied || pending) return
    setError('')
    setPending(true)
    try {
      await activitiesApi.apply(activityId, session)
      setApplied(true)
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
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button
            type="button"
            className={`btn btn-primary w-full ${applied ? 'btn-disabled' : ''}`}
            disabled={applied || pending}
            onClick={onApply}
          >
            {applied ? 'Applied' : pending ? 'Applying…' : 'Apply'}
          </button>
        </div>
      ) : null}
    </>
  )
}
