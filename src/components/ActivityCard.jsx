import { Calendar, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  formatActivityCardDate,
  formatActivityCardTime,
  formatActivityDate,
  formatActivityTimeRange,
  formatTimeValue,
} from '../lib/activityFormat.js'
import { LocationLine } from './LocationLine.jsx'

const scheduleChipClass =
  'flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-2.5 py-1.5 text-sm leading-5 text-[#6B7280]'

export function ActivitySchedule({ activity }) {
  const date = formatActivityDate(activity.startDate)
  const time =
    formatActivityTimeRange(activity) ||
    (activity.startTime && activity.endTime
      ? `${formatTimeValue(activity.startTime)} - ${formatTimeValue(activity.endTime)}`
      : '')

  if (!date && !time) {
    return null
  }

  return (
    <div className="flex flex-wrap gap-2">
      {date ? (
        <span className={scheduleChipClass}>
          <Calendar size={14} className="shrink-0 text-[#0F766E]" strokeWidth={1.75} aria-hidden />
          {date}
        </span>
      ) : null}
      {time ? (
        <span className={scheduleChipClass}>
          <Clock size={14} className="shrink-0 text-[#0F766E]" strokeWidth={1.75} aria-hidden />
          {time}
        </span>
      ) : null}
    </div>
  )
}

function ActivityCardSchedule({ activity }) {
  const date = formatActivityCardDate(activity)
  const time = formatActivityCardTime(activity)
  if (!date && !time) return null

  return (
    <div className="flex flex-col gap-0.5 text-sm leading-5 text-[#6B7280]">
      {date ? (
        <p className="flex items-center gap-1.5">
          <Calendar size={14} className="shrink-0 text-[#0F766E]" strokeWidth={1.75} aria-hidden />
          {date}
        </p>
      ) : null}
      {time ? (
        <p className="flex items-center gap-1.5">
          <Clock size={14} className="shrink-0 text-[#0F766E]" strokeWidth={1.75} aria-hidden />
          {time}
        </p>
      ) : null}
    </div>
  )
}

const cardShellClass = 'flex flex-col gap-3 rounded-xl bg-white p-3.5 shadow-sm'

export function ActivityCard({ activity, showApplicants = false, detailTo = '' }) {
  const body = (
    <>
      <div className="flex items-center gap-3.5">
        {activity.photo ? (
          <img
            src={activity.photo}
            alt=""
            width="80"
            height="90"
            className="h-[90px] w-20 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <div
            className="flex h-[90px] w-20 shrink-0 items-center justify-center rounded-lg bg-[#E5E7EB] text-xs text-[#6B7280]"
            aria-hidden
          >
            No photo
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="text-lg leading-6 font-semibold text-[#1F2937]">{activity.title}</h3>
          <p className="text-sm leading-5 text-[#1F2937]">{activity.organisation}</p>
          <LocationLine className="text-sm leading-5">{activity.district}</LocationLine>
          <ActivityCardSchedule activity={activity} />
        </div>
      </div>
      {showApplicants ? (
        <div className="flex items-center justify-between gap-3 border-t border-[#F3F4F6] pt-2.5 text-sm whitespace-nowrap">
          <p className="font-medium text-[#0F766E]">{activity.applicants} Applicants</p>
          <p className="text-[#6B7280]">Review applications →</p>
        </div>
      ) : null}
    </>
  )

  if (detailTo) {
    return (
      <Link to={detailTo} className={`block ${cardShellClass}`}>
        {body}
      </Link>
    )
  }

  return <article className={cardShellClass}>{body}</article>
}
