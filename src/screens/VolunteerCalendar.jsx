import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin } from 'lucide-react'
import { weekdays } from '../lib/timetable.js'

function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTimeRange(start, end) {
  const format = (value) => {
    const [hours, minutes] = value.slice(0, 5).split(':').map(Number)
    const suffix = hours < 12 ? 'AM' : 'PM'
    return {
      time: `${hours % 12 || 12}:${String(minutes).padStart(2, '0')}`,
      suffix,
    }
  }
  const startTime = format(start)
  const endTime = format(end)
  const startLabel =
    startTime.suffix === endTime.suffix ? startTime.time : `${startTime.time} ${startTime.suffix}`
  return `${startLabel}–${endTime.time} ${endTime.suffix}`
}

function assignmentOccurrences(assignments, activities) {
  return assignments.flatMap((assignment) => {
    const activity = activities.find((item) => item.id === assignment.activityId)
    const occurrences = []
    const start = new Date(`${assignment.date}T12:00:00`)
    const end = new Date(`${assignment.repeatUntil || assignment.date}T12:00:00`)
    for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 7)) {
      occurrences.push({
        ...assignment,
        occurrenceDate: dateKey(date),
        title: activity?.title ?? 'Shift',
        place: activity?.place ?? '',
        time:
          assignment.time ||
          (assignment.startTime && assignment.endTime
            ? formatTimeRange(assignment.startTime, assignment.endTime)
            : ''),
      })
    }
    return occurrences
  })
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T12:00:00`))
}

export function VolunteerCalendar({ assignments, activities }) {
  const occurrences = useMemo(
    () => assignmentOccurrences(assignments, activities),
    [assignments, activities],
  )
  const [month, setMonth] = useState(() =>
    assignments.length ? new Date(`${assignments[0].date}T12:00:00`) : new Date(),
  )
  const [detailsShift, setDetailsShift] = useState(null)

  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1)
  const calendarStart = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth(),
    1 - ((monthStart.getDay() + 6) % 7),
  )
  const days = Array.from(
    { length: 42 },
    (_, index) =>
      new Date(calendarStart.getFullYear(), calendarStart.getMonth(), calendarStart.getDate() + index),
  )
  const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(month)

  return (
    <>
      <section
        aria-label={`${monthLabel} assigned shifts`}
        className="rounded-xl bg-white p-4 shadow-sm"
      >
        <p className="text-sm font-semibold tracking-[0.14em] text-[#0F766E]">SHIFT CALENDAR</p>
        <h2 className="mt-2 text-2xl font-semibold text-[#1F2937]">{monthLabel}</h2>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
            className="flex size-10 items-center justify-center rounded-full border border-[#D1D5DB] text-[#1F2937]"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
            className="flex size-10 items-center justify-center rounded-full border border-[#D1D5DB] text-[#1F2937]"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-[#D1D5DB]">
          <div className="grid grid-cols-7 bg-[#F3F4F6]">
            {weekdays.map((day) => (
              <span
                key={day}
                className="border-r border-b border-[#D1D5DB] py-2 text-center text-[11px] font-semibold tracking-wide text-[#6B7280] last:border-r-0"
              >
                {day.toUpperCase()}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = dateKey(day)
              const inMonth = day.getMonth() === month.getMonth()
              const shifts = occurrences.filter((shift) => shift.occurrenceDate === key)
              return (
                <div
                  key={key}
                  aria-label={key}
                  className={`flex min-h-[74px] min-w-0 flex-col items-start border-r border-b border-[#D1D5DB] p-1.5 last:border-r-0 ${
                    inMonth ? 'bg-white' : 'bg-[#F3F4F6]'
                  }`}
                >
                  <span className={`text-sm font-medium ${inMonth ? 'text-[#1F2937]' : 'text-[#9CA3AF]'}`}>
                    {day.getDate()}
                  </span>
                  <span className="mt-1 flex w-full flex-col gap-1">
                    {shifts.slice(0, 2).map((shift) => (
                      <button
                        key={`${shift.id}-${shift.occurrenceDate}`}
                        type="button"
                        title={`${shift.title}${shift.time ? ` · ${shift.time}` : ''}`}
                        aria-label={`${shift.time ? `${shift.time}, ` : ''}${shift.title}`}
                        onClick={() => setDetailsShift(shift)}
                        className="w-full truncate rounded-md bg-[#F8F1EB] px-1 py-1 text-left text-[10px] font-medium leading-none text-[#9A5B3C]"
                      >
                        {shift.time ? shift.time.split('–')[0].trim() : shift.title}
                      </button>
                    ))}
                    {shifts.length > 2 ? (
                      <span className="text-[10px] text-[#6B7280]">+{shifts.length - 2}</span>
                    ) : null}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {detailsShift ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetailsShift(null)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="assigned-shift-heading"
            className="w-full max-w-[402px] rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="assigned-shift-heading" className="text-xl font-semibold text-[#1F2937]">
                  {detailsShift.title}
                </h3>
                <p className="mt-1 text-sm text-[#6B7280]">
                  {formatDate(detailsShift.occurrenceDate)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailsShift(null)}
                aria-label="Close shift details"
                className="rounded-full px-3 py-1 text-sm text-[#6B7280]"
              >
                Close
              </button>
            </div>
            <div className="mt-4 flex flex-col gap-2 text-sm leading-5 text-[#6B7280]">
              <p className="flex items-center gap-2">
                <CalendarDays size={18} aria-hidden="true" />
                {formatDate(detailsShift.occurrenceDate)}
              </p>
              <p className="flex items-center gap-2">
                <Clock3 size={18} aria-hidden="true" />
                {detailsShift.time || 'Time not set'}
              </p>
              {detailsShift.place ? (
                <p className="flex items-center gap-2">
                  <MapPin size={18} aria-hidden="true" />
                  {detailsShift.place}
                </p>
              ) : null}
              {detailsShift.remarks ? <p>Remarks: {detailsShift.remarks}</p> : null}
            </div>
          </section>
        </div>
      ) : null}
    </>
  )
}
