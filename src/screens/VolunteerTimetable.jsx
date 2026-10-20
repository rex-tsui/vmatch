import chevronLeft from '../assets/chevron-left.svg'
import chevronRight from '../assets/chevron-right.svg'
import { AppHeader, RoleTag } from '../components/AppHeader.jsx'
import { BottomNav } from '../components/BottomNav.jsx'
import { PhoneShell } from '../components/PhoneShell.jsx'
import { ShiftCard, ShiftCount } from '../components/ShiftCard.jsx'
import {
  may2025Weeks,
  volunteerAssignedDays,
  volunteerShifts,
  weekdays,
} from '../lib/timetable.js'

function DayCell({ day }) {
  const assigned = day !== null && volunteerAssignedDays.includes(day)
  return (
    <div className="flex h-10 flex-col items-center justify-center gap-0.5">
      <span className={`text-[13px] ${assigned ? 'font-bold text-[#0F766E]' : 'text-[#1F2937]'}`}>
        {day ?? ''}
      </span>
      <span className={`size-1.5 rounded-full ${assigned ? 'bg-[#0F766E]' : 'bg-transparent'}`} />
    </div>
  )
}

function MonthCalendar() {
  return (
    <section aria-label="May 2025" className="rounded-xl bg-white px-3 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold text-[#0F766E]">MAY 2025</p>
          <h2 className="text-base leading-[22px] font-semibold text-[#1F2937]">May 2025</h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Previous month"
            className="flex size-8 items-center justify-center rounded-full bg-[#F3F4F6]"
          >
            <img src={chevronLeft} alt="" width="16" height="16" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            className="flex size-8 items-center justify-center rounded-full bg-[#F3F4F6]"
          >
            <img src={chevronRight} alt="" width="16" height="16" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 text-center text-[10px] font-semibold text-[#6B7280]">
        {weekdays.map((day) => (
          <span key={day} className="py-1">
            {day}
          </span>
        ))}
      </div>
      {may2025Weeks.map((week) => (
        <div key={week.join('-')} className="grid grid-cols-7">
          {week.map((day, index) => (
            <DayCell key={day ?? `empty-${index}`} day={day} />
          ))}
        </div>
      ))}
      <p className="mt-2 flex items-center gap-2 text-xs text-[#6B7280]">
        <span className="size-2 rounded-full bg-[#0F766E]" />
        Assigned shift
      </p>
    </section>
  )
}

export function VolunteerTimetable() {
  return (
    <PhoneShell
      header={<AppHeader trailing={<RoleTag>Volunteer</RoleTag>} />}
      footer={<BottomNav role="volunteer" />}
    >
      <div className="bg-white px-6 pt-2 pb-6">
        <h1 className="text-[28px] leading-[34px] font-bold text-[#1F2937]">Timetable</h1>
      </div>
      <div className="flex flex-col gap-4 px-6 py-6">
        <p className="text-sm leading-[21px] text-[#6B7280]">See the shifts assigned to you.</p>
        <ShiftCount count={volunteerShifts.length} />
        {volunteerShifts.map((shift) => (
          <ShiftCard key={shift.id} day={shift.day} month={shift.month} cause={shift.cause} title={shift.title}>
            <p className="text-[13px] leading-[18px] text-[#6B7280]">{shift.organisation}</p>
            <p className="text-xs leading-[17px] text-[#6B7280]">{shift.place}</p>
            <p className="text-xs leading-[17px] text-[#6B7280]">{shift.when}</p>
          </ShiftCard>
        ))}
        <MonthCalendar />
      </div>
    </PhoneShell>
  )
}
