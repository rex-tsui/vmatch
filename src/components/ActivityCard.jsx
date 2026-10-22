import { LocationLine } from './LocationLine.jsx'

export function ActivityCard({ activity, showApplicants = false }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl bg-white p-3.5 shadow-sm">
      <div className="flex items-center gap-3.5">
        <img
          src={activity.photo}
          alt=""
          width="80"
          height="90"
          className="h-[90px] w-20 shrink-0 rounded-lg object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="text-lg leading-6 font-semibold text-[#1F2937]">{activity.title}</h3>
          {showApplicants ? null : <p className="text-sm leading-5 text-[#1F2937]">{activity.organisation}</p>}
          <LocationLine className="text-sm leading-5">{activity.district}</LocationLine>
          <p className="text-sm leading-5 text-[#6B7280]">{activity.when}</p>
        </div>
      </div>
      {showApplicants ? (
        <div className="flex items-center justify-between gap-3 border-t border-[#F3F4F6] pt-2.5 text-sm whitespace-nowrap">
          <p className="font-medium text-[#0F766E]">{activity.applicants} Applicants</p>
          <p className="text-[#6B7280]">Review applications →</p>
        </div>
      ) : null}
    </article>
  )
}
