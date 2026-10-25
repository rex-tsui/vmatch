import { CountBadge } from './AppHeader.jsx'
import { SectionHeading } from './Section.jsx'

export const shiftCardTitleClass = 'text-lg leading-6 font-semibold text-[#1F2937]'
export const shiftCardMetaClass = 'text-sm leading-5'

export function DateBadge({ day, month }) {
  return (
    <div className="flex h-[90px] w-20 shrink-0 flex-col items-center justify-center rounded-lg bg-[#F8F1EB]">
      <span className="text-lg leading-none font-bold text-[#1F2937]">{day}</span>
      <span className="mt-1 text-[10px] font-semibold tracking-wide text-[#9A5B3C]">{month}</span>
    </div>
  )
}

export function ShiftCard({ day, month, title, children }) {
  return (
    <article className="flex items-center gap-3.5 rounded-xl bg-white p-3.5 shadow-sm">
      <DateBadge day={day} month={month} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className={shiftCardTitleClass}>{title}</h3>
        {children}
      </div>
    </article>
  )
}

export function ShiftCount({ count }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <SectionHeading className="min-w-0 flex-1">Assigned shifts</SectionHeading>
      <CountBadge>{count}</CountBadge>
    </div>
  )
}
