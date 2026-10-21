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
        <div className={`flex min-w-0 flex-1 flex-col ${showApplicants ? 'gap-1.5' : 'gap-1'}`}>
          <p className="text-[11px] font-semibold text-[#9A5B3C]">{activity.cause}</p>
          <h3 className="text-base leading-[21px] font-semibold text-[#1F2937]">{activity.title}</h3>
          {showApplicants ? null : (
            <p className="text-[13px] leading-[18px] text-[#6B7280]">{activity.organisation}</p>
          )}
          <p className="text-xs leading-[17px] text-[#6B7280]">{activity.district}</p>
          <p className="text-xs leading-[17px] text-[#6B7280]">{activity.when}</p>
        </div>
      </div>
      {showApplicants ? (
        <div className="flex items-center justify-between gap-3 border-t border-[#F3F4F6] pt-2.5 text-xs whitespace-nowrap">
          <p className="font-medium text-[#0F766E]">{activity.applicants} Applicants</p>
          <p className="text-[#6B7280]">Review applications →</p>
        </div>
      ) : null}
    </article>
  )
}
