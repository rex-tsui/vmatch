import mapPin from '../assets/map-pin.svg'
import { ActivityCard } from '../components/ActivityCard.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { openActivities } from '../lib/activities.js'

export function VolunteerActivities() {
  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle>Open activities</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-[21px] text-[#6B7280]">
            A few hours of your time can mean the world to someone nearby.
          </p>
          <div className="flex items-center gap-2 rounded-xl bg-[#F0FDFA] p-3.5">
            <img src={mapPin} alt="" width="20" height="20" />
            <p className="text-[13px] font-medium text-[#115E59]">Good things happening in Hong Kong</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 flex-1 text-base leading-[22px] font-semibold text-[#1F2937]">
            Open for applications
          </h2>
          <span className="rounded-full bg-[#F0FDFA] px-3 py-0.5 text-xs leading-5 text-[#115E59]">
            {openActivities.length}
          </span>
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
