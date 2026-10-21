import { Link, useLocation } from 'react-router-dom'
import activitiesIcon from '../assets/activities.svg'
import organisationIcon from '../assets/organisation.svg'
import profileIcon from '../assets/profile.svg'
import timetableIcon from '../assets/timetable.svg'
import { activitiesPath, homePath, timetablePath } from '../lib/accounts.js'

const volunteerTabs = [
  { id: 'activities', label: 'Activities', icon: activitiesIcon, to: activitiesPath('volunteer') },
  { id: 'timetable', label: 'Timetable', icon: timetableIcon, to: timetablePath('volunteer') },
  { id: 'profile', label: 'Profile', icon: profileIcon, to: homePath('volunteer') },
]

const coordinatorTabs = [
  { id: 'activities', label: 'Activities', icon: activitiesIcon, to: activitiesPath('coordinator') },
  { id: 'timetable', label: 'Timetable', icon: timetableIcon, to: timetablePath('coordinator') },
  { id: 'organisation', label: 'Organization', icon: organisationIcon, to: homePath('coordinator') },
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

function NavIcon({ src, active }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-5 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${active ? 'bg-[#0F766E]' : 'bg-[#1F2937]'}`}
      style={{
        maskImage: `url("${src}")`,
        WebkitMaskImage: `url("${src}")`,
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
      }}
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
              <NavIcon src={tab.icon} active={active} />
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
