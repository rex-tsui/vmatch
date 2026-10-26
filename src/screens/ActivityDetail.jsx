import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { ActivitySchedule } from '../components/ActivityCard.jsx'
import { CountBadge } from '../components/AppHeader.jsx'
import { SectionHeading } from '../components/Section.jsx'

function ActivityDetailContent({ activityId, cachedActivity, activitiesApi }) {
  const [activity, setActivity] = useState(cachedActivity)
  const [applicants, setApplicants] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (cachedActivity || !activitiesApi?.getById) {
      return undefined
    }
    let active = true
    void Promise.resolve(activitiesApi.getById(activityId))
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
  }, [activitiesApi, activityId, cachedActivity])

  useEffect(() => {
    if (!activitiesApi?.listApplicants) return undefined
    let active = true
    void Promise.resolve(activitiesApi.listApplicants(activityId))
      .then((rows) => {
        if (active) setApplicants(rows)
      })
      .catch(() => {
        if (active) setApplicants([])
      })
    return () => {
      active = false
    }
  }, [activitiesApi, activityId])

  const photo = activity?.photo ?? null

  if (!cachedActivity && !activitiesApi?.getById) {
    return <p className="px-6 py-6 text-sm text-red-600">Activities are not available.</p>
  }
  if (error) {
    return <p className="px-6 py-6 text-sm text-red-600">{error}</p>
  }
  if (!activity) {
    return <p className="px-6 py-6 text-sm text-[#6B7280]">Loading…</p>
  }

  return (
    <div className="flex flex-col gap-5 px-6 py-6">
      {photo ? (
        <img src={photo} alt="" className="h-44 w-full rounded-xl object-cover" width="354" height="176" />
      ) : (
        <div className="flex h-44 w-full items-center justify-center rounded-xl bg-[#E5E7EB] text-sm text-[#6B7280]">
          No photo
        </div>
      )}
      <div className="flex flex-col gap-2">
        {activity.published ? (
          <span className="inline-flex w-fit rounded-full bg-[#F0FDFA] px-3 py-0.5 text-sm leading-5 font-semibold text-[#115E59]">
            Open for applications
          </span>
        ) : null}
        <h2 className="font-display text-2xl font-bold text-[#1F2937]">{activity.title}</h2>
        <p className="text-sm text-[#6B7280]">By {activity.organisation}</p>
      </div>
      <div className="flex flex-col gap-4 rounded-xl bg-white p-3.5 shadow-sm">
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
          <p className="mt-1.5 text-sm leading-5 text-[#374151]">
            {activity.capacity} places · {applicants.length} applicants to review
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <SectionHeading className="min-w-0 flex-1">Applicants</SectionHeading>
        <CountBadge>{applicants.length}</CountBadge>
      </div>
      <div className="flex flex-col gap-3">
        {applicants.length === 0 ? (
          <p className="text-sm leading-5 text-[#6B7280]">No applicants yet.</p>
        ) : (
          applicants.map((applicant) => (
            <article
              key={applicant.profileId}
              className="flex items-center gap-3 rounded-xl bg-white p-3.5 shadow-sm"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#E5E7EB] text-sm font-semibold text-[#6B7280]">
                {applicant.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1F2937]">{applicant.name}</p>
                {applicant.summary ? (
                  <p className="text-sm leading-5 text-[#6B7280]">{applicant.summary}</p>
                ) : null}
              </div>
              <Link
                to={`/organisation/activities/${activityId}/applicants/${applicant.profileId}`}
                className="btn inline-flex w-auto shrink-0 border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-semibold text-[#1F2937] no-underline"
              >
                Review
              </Link>
            </article>
          ))
        )}
      </div>
    </div>
  )
}

export function ActivityDetail() {
  const { activityId } = useParams()
  const location = useLocation()
  const { activities: activitiesApi } = useAuth()
  const cachedActivity =
    location.state?.activity?.id === activityId ? location.state.activity : null

  return (
    <>
      <div className="flex items-center gap-2 bg-white px-6 pt-2 pb-6">
        <Link to="/organisation/activities" className="text-[#374151]" aria-label="Back to My activities">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-display text-lg font-semibold text-[#1F2937]">Activity detail</h1>
      </div>
      <ActivityDetailContent
        key={activityId}
        activityId={activityId}
        cachedActivity={cachedActivity}
        activitiesApi={activitiesApi}
      />
    </>
  )
}
