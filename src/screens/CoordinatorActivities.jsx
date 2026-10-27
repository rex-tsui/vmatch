import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { ActivityCard } from '../components/ActivityCard.jsx'
import { CountBadge } from '../components/AppHeader.jsx'
import { PrimaryButton } from '../components/Fields.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { Description, SectionHeading } from '../components/Section.jsx'

export function CoordinatorActivities() {
  const navigate = useNavigate()
  const { activities: activitiesApi } = useAuth()
  const [activities, setActivities] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    activitiesApi
      .listCoordinatorPublished()
      .then((rows) => {
        if (active) setActivities(rows)
      })
      .catch((caught) => {
        if (active) setError(caught.message)
      })
    return () => {
      active = false
    }
  }, [activitiesApi])

  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle filter>My activities</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <Description>Bring people together. Keep good growing.</Description>
        <PrimaryButton type="button" onClick={() => navigate('/organisation/activities/new')}>
          Add activity
        </PrimaryButton>
        <div className="flex items-center justify-between gap-3">
          <SectionHeading className="min-w-0 flex-1">Your activities</SectionHeading>
          <CountBadge>{activities.length}</CountBadge>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex flex-col gap-3.5">
          {activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              showApplicants
              detailTo={`/organisation/activities/${activity.id}`}
            />
          ))}
        </div>
      </div>
    </>
  )
}
