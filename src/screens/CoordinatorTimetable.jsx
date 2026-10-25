import { PageTitle } from '../components/PageTitle.jsx'
import { Description, SectionHeading } from '../components/Section.jsx'
import { ShiftCard, ShiftCount, shiftCardMetaClass } from '../components/ShiftCard.jsx'
import { coordinatorShifts, coordinatorWeek } from '../lib/timetable.js'

function WeekCalendar() {
  return (
    <section aria-label="12–18 May 2025" className="rounded-xl bg-white px-3 py-4 shadow-sm">
      <Description>See who is assigned, and the hours still open.</Description>
      <SectionHeading className="mt-3">12–18 May 2025</SectionHeading>
      <div className="mt-3 flex gap-1">
        {coordinatorWeek.map((day) => (
          <div
            key={day.label}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-0.5 py-2 ${
              day.time ? 'bg-[#F8F1EB]' : 'bg-[#F3F4F6]'
            }`}
          >
            <span className="text-sm font-semibold text-[#6B7280]">{day.label}</span>
            <span className={`text-base font-bold ${day.time ? 'text-[#0F766E]' : 'text-[#1F2937]'}`}>
              {day.date}
            </span>
            {day.time ? (
              <span className="text-xs leading-none font-semibold text-[#0F766E]">{day.time}</span>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}

export function CoordinatorTimetable() {
  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle schedule>Timetable</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <WeekCalendar />
        <ShiftCount count={coordinatorShifts.length} />
        <div className="flex flex-col gap-3.5">
          {coordinatorShifts.map((shift) => (
            <ShiftCard key={shift.id} day={shift.day} month={shift.month} title={shift.title}>
              <p className={`${shiftCardMetaClass} text-[#6B7280]`}>
                {shift.volunteer} · {shift.role}
              </p>
              <p className={`${shiftCardMetaClass} text-[#6B7280]`}>{shift.when}</p>
              <p className={`${shiftCardMetaClass} font-semibold text-[#0F766E]`}>{shift.people}</p>
            </ShiftCard>
          ))}
        </div>
      </div>
    </>
  )
}
