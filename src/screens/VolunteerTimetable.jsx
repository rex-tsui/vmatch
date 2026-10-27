import { ChevronLeft, ChevronRight } from 'lucide-react'
import { LocationLine } from '../components/LocationLine.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { Description, SectionHeading } from '../components/Section.jsx'
import { ShiftCard, ShiftCount, shiftCardMetaClass } from '../components/ShiftCard.jsx'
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
      <span className={`text-sm ${assigned ? 'font-bold text-[#0F766E]' : 'text-[#1F2937]'}`}>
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
        <SectionHeading>May 2025</SectionHeading>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Previous month"
            className="flex size-8 items-center justify-center rounded-full bg-[#F3F4F6]"
          >
            <ChevronLeft size={16} className="text-[#374151]" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            className="flex size-8 items-center justify-center rounded-full bg-[#F3F4F6]"
          >
            <ChevronRight size={16} className="text-[#374151]" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 text-center text-sm font-semibold text-[#6B7280]">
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
    </section>
  )
}

export function VolunteerTimetable() {
  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle schedule>Timetable</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <Description>See the shifts assigned to you.</Description>
        <ShiftCount count={volunteerShifts.length} />
        <div className="flex flex-col gap-3.5">
          {volunteerShifts.map((shift) => (
            <ShiftCard key={shift.id} day={shift.day} month={shift.month} title={shift.title}>
              <p className={`${shiftCardMetaClass} text-[#1F2937]`}>{shift.organisation}</p>
              <LocationLine className={shiftCardMetaClass}>{shift.place}</LocationLine>
              <p className={`${shiftCardMetaClass} text-[#6B7280]`}>{shift.when}</p>
            </ShiftCard>
          ))}
        </div>
        <MonthCalendar />
      </div>
    </>
  )
}
