import { ActivityCard } from '../components/ActivityCard.jsx'
import { CountBadge } from '../components/AppHeader.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { openActivities } from '../lib/activities.js'

export function VolunteerActivities() {
  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle>Open activities</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <p className="text-sm leading-[21px] text-[#6B7280]">
          A few hours of your time can mean the world to someone nearby.
        </p>
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 flex-1 text-base leading-[22px] font-semibold text-[#1F2937]">
            Open for applications
          </h2>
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
