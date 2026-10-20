export function DateBadge({ day, month }) {
  return (
    <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F8F1EB]">
      <span className="text-lg leading-none font-bold text-[#1F2937]">{day}</span>
      <span className="mt-1 text-[10px] font-semibold tracking-wide text-[#9A5B3C]">{month}</span>
    </div>
  )
}

export function ShiftCard({ day, month, cause, title, children }) {
  return (
    <article className="flex items-center gap-3.5 rounded-xl bg-white p-3.5 shadow-sm">
      <DateBadge day={day} month={month} />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#9A5B3C]">{cause}</p>
        <h3 className="text-base leading-[21px] font-semibold text-[#1F2937]">{title}</h3>
        {children}
      </div>
    </article>
  )
}

export function ShiftCount({ count }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base leading-[22px] font-semibold text-[#1F2937]">Assigned shifts</h2>
      <p className="text-xs text-[#6B7280]">{count} assigned</p>
    </div>
  )
}
