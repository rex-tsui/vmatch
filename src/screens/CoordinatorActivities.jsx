import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { ActivityFilterModal } from '../components/ActivityFilterModal.jsx'
import { ActivityCard } from '../components/ActivityCard.jsx'
import { CountBadge } from '../components/AppHeader.jsx'
import { PrimaryButton, SecondaryButton } from '../components/Fields.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { Description, SectionHeading } from '../components/Section.jsx'
import { EMPTY_ACTIVITY_FILTERS, filterActivities } from '../lib/activityFilters.js'

export function CoordinatorActivities() {
  const navigate = useNavigate()
  const { activities: activitiesApi } = useAuth()
  const [activities, setActivities] = useState([])
  const [filters, setFilters] = useState(EMPTY_ACTIVITY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [error, setError] = useState('')
  const filteredActivities = filterActivities(activities, filters)
  const openFilters = useCallback(() => setFilterOpen(true), [])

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
        <PageTitle filter onFilter={openFilters}>My activities</PageTitle>
        <SecondaryButton className="mt-4" onClick={() => navigate('/organisation/feedback')}>
          View feedback
        </SecondaryButton>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <Description>Bring people together. Keep good growing.</Description>
        <PrimaryButton type="button" onClick={() => navigate('/organisation/activities/new')}>
          Add activity
        </PrimaryButton>
        <div className="flex items-center justify-between gap-3">
          <SectionHeading className="min-w-0 flex-1">Your activities</SectionHeading>
          <CountBadge>{filteredActivities.length}</CountBadge>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex flex-col gap-3.5">
          {filteredActivities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              showApplicants
              detailTo={`/organisation/activities/${activity.id}`}
            />
          ))}
          {filteredActivities.length === 0 && !error ? (
            <p className="py-8 text-center text-sm text-[#6B7280]">
              No activities match these filters.
            </p>
          ) : null}
        </div>
      </div>
      {filterOpen ? (
        <ActivityFilterModal
          open={filterOpen}
          activities={activities}
          filters={filters}
          onApply={setFilters}
          onClose={() => setFilterOpen(false)}
        />
      ) : null}
    </>
  )
}
