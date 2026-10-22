import { ActivityCard } from '../components/ActivityCard.jsx'
import { CountBadge } from '../components/AppHeader.jsx'
import { PrimaryButton } from '../components/Fields.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { publishedActivities } from '../lib/activities.js'

export function CoordinatorActivities() {
  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle>My activities</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <p className="text-sm leading-[21px] text-[#6B7280]">Bring people together. Keep good growing.</p>
        <PrimaryButton>Add activity</PrimaryButton>
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 flex-1 text-base leading-[22px] font-semibold text-[#1F2937]">Your activities</h2>
          <CountBadge>{publishedActivities.length}</CountBadge>
        </div>
        <div className="flex flex-col gap-3.5">
          {publishedActivities.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} showApplicants />
          ))}
        </div>
      </div>
    </>
  )
}
