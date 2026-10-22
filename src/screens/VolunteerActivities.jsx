import { ActivityCard } from '../components/ActivityCard.jsx'
import { CountBadge } from '../components/AppHeader.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { Description, SectionHeading } from '../components/Section.jsx'
import { openActivities } from '../lib/activities.js'

export function VolunteerActivities() {
  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle filter>Open activities</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <Description>A few hours of your time can mean the world to someone nearby.</Description>
        <div className="flex items-center justify-between gap-3">
          <SectionHeading className="min-w-0 flex-1">Open for applications</SectionHeading>
          <CountBadge>{openActivities.length}</CountBadge>
        </div>
        <div className="flex flex-col gap-3.5">
          {openActivities.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      </div>
    </>
  )
}
