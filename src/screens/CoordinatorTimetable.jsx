import { AppHeader, RoleTag } from '../components/AppHeader.jsx'
import { BottomNav } from '../components/BottomNav.jsx'
import { PhoneShell } from '../components/PhoneShell.jsx'
import { ShiftCard, ShiftCount } from '../components/ShiftCard.jsx'
import { coordinatorShifts, coordinatorWeek } from '../lib/timetable.js'

function WeekCalendar() {
  return (
    <section aria-label="12–18 May 2025" className="rounded-xl bg-white px-3 py-4 shadow-sm">
      <p className="text-base leading-[22px] text-[#6B7280]">
        See who is assigned, and the hours still open.
      </p>
      <h2 className="mt-3 text-lg leading-[22px] font-semibold text-[#1F2937]">12–18 May 2025</h2>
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
    <PhoneShell
      header={<AppHeader trailing={<RoleTag>Coordinator</RoleTag>} />}
      footer={<BottomNav role="coordinator" />}
    >
      <div className="bg-white px-6 pt-2 pb-6">
        <h1 className="text-[32px] leading-[38px] font-bold text-[#1F2937]">Timetable</h1>
      </div>
      <div className="flex flex-col gap-4 px-6 py-6">
        <WeekCalendar />
        <ShiftCount count={coordinatorShifts.length} />
        {coordinatorShifts.map((shift) => (
          <ShiftCard key={shift.id} day={shift.day} month={shift.month} cause={shift.cause} title={shift.title}>
            <p className="text-sm leading-5 text-[#6B7280]">
              {shift.volunteer} · {shift.role}
            </p>
            <p className="text-sm leading-5 text-[#6B7280]">{shift.when}</p>
            <p className="text-sm font-semibold text-[#0F766E]">{shift.people}</p>
          </ShiftCard>
        ))}
      </div>
    </PhoneShell>
  )
}
