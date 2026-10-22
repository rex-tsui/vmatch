import { Briefcase, Building, Calendar, User } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { activitiesPath, homePath, timetablePath } from '../lib/accounts.js'

const volunteerTabs = [
  { id: 'activities', label: 'Activities', icon: Briefcase, to: activitiesPath('volunteer') },
  { id: 'timetable', label: 'Timetable', icon: Calendar, to: timetablePath('volunteer') },
  { id: 'profile', label: 'Profile', icon: User, to: homePath('volunteer') },
]

const coordinatorTabs = [
  { id: 'activities', label: 'Activities', icon: Briefcase, to: activitiesPath('coordinator') },
  { id: 'timetable', label: 'Timetable', icon: Calendar, to: timetablePath('coordinator') },
  { id: 'organisation', label: 'Organization', icon: Building, to: homePath('coordinator') },
]

function tabIsCurrent(tab, role, pathname) {
  if (tab.id === 'activities') {
    return pathname === activitiesPath(role)
  }
  if (tab.id === 'timetable') {
    return pathname === timetablePath(role)
  }
  if (tab.id === 'profile' || tab.id === 'organisation') {
    return pathname === homePath(role)
  }
  return false
}

function NavIcon({ icon, active }) {
  const Glyph = icon
  return (
    <Glyph
      size={20}
      strokeWidth={1.5}
      className={`transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${active ? 'text-[#0F766E]' : 'text-[#1F2937]'}`}
    />
  )
}

export function BottomNav({ role }) {
  const { pathname } = useLocation()
  const tabs = role === 'coordinator' ? coordinatorTabs : volunteerTabs
  const activeIndex = tabs.findIndex((tab) => tabIsCurrent(tab, role, pathname))

  return (
    <nav aria-label="Primary" className="border-t border-[#E5E7EB] bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="nav-tabs relative flex h-14" style={{ '--nav-index': Math.max(activeIndex, 0) }}>
        <span aria-hidden="true" className="nav-indicator pointer-events-none absolute top-0 left-0 h-0.5 bg-[#0F766E]" />
        {tabs.map((tab) => {
          const active = tabIsCurrent(tab, role, pathname)
          const className = 'relative flex min-w-0 flex-1 items-center justify-center'
          const content = (
            <>
              <NavIcon icon={tab.icon} active={active} />
              <span className="sr-only">{tab.label}</span>
            </>
          )
          return (
            <Link key={tab.id} to={tab.to} aria-current={active ? 'page' : undefined} className={className}>
              {content}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
