import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { listItems } from '../lib/accounts.js'
import { formatActivityDate, formatTimeValue } from '../lib/activityFormat.js'

function Detail({ title, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">{title}</h2>
      <div className="text-base leading-[22px] text-[#374151]">{children}</div>
    </div>
  )
}

function CauseTags({ items }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Causes of interest</h2>
      <div className="flex flex-wrap gap-2">
        {listItems(items).map((cause) => (
          <span key={cause} className="badge badge-outline border-0 bg-[#F8F1EB] text-sm text-[#9A5B3C]">
            {cause}
          </span>
        ))}
      </div>
    </div>
  )
}

function availabilityLabel(choice) {
  if (!choice.joining) return 'Not joining'
  if (!choice.startTime || !choice.endTime) return 'Joining'
  return `${formatTimeValue(choice.startTime)}–${formatTimeValue(choice.endTime)}`
}

export function Applicant() {
  const { activityId, profileId } = useParams()
  const { activities: activitiesApi } = useAuth()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activitiesApi?.getApplicantProfile) return undefined
    let active = true
    void Promise.resolve(activitiesApi.getApplicantProfile(activityId, profileId))
      .then((row) => {
        if (!active) return
        setProfile(row)
      })
      .catch((caught) => {
        if (active) setError(caught.message)
      })
    return () => {
      active = false
    }
  }, [activitiesApi, activityId, profileId])

  return (
    <>
      <div className="flex items-center gap-2 bg-white px-6 pt-2 pb-6">
        <Link
          to={`/organisation/activities/${activityId}`}
          className="text-[#374151]"
          aria-label="Back to Activity detail"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-display text-lg font-semibold text-[#1F2937]">Applicant</h1>
      </div>
      {error ? <p className="px-6 py-6 text-sm text-red-600">{error}</p> : null}
      {!profile && !error ? <p className="px-6 py-6 text-sm text-[#6B7280]">Loading…</p> : null}
      {profile ? (
        <div className="flex flex-col gap-5 px-6 py-6">
          <p className="text-[28px] leading-[34px] font-bold text-[#1F2937]">{profile.fullName}</p>
          <section className="card bg-white shadow-sm">
            <div className="card-body gap-5 p-5">
              <Detail title="About me">{profile.about}</Detail>
              <Detail title="Preferred districts">{profile.districts}</Detail>
              <CauseTags items={profile.causes} />
              <Detail title="Skills">{profile.skills}</Detail>
              <Detail title="Languages">{profile.languages}</Detail>
              <Detail title="Days">{profile.days}</Detail>
              <Detail title="Time of day">{profile.timeOfDay}</Detail>
              <Detail title="Activity availability">
                {profile.availability?.length ? (
                  <div className="flex flex-col gap-2">
                    {profile.availability.map((choice) => (
                      <p key={choice.date}>
                        {formatActivityDate(choice.date)} · {availabilityLabel(choice)}
                      </p>
                    ))}
                  </div>
                ) : (
                  'No date choices available.'
                )}
              </Detail>
              <Detail title="Volunteering experience">{profile.experience}</Detail>
            </div>
          </section>
        </div>
      ) : null}
    </>
  )
}
