import activitiesIcon from '../assets/activities.svg'
import organisationIcon from '../assets/organisation.svg'
import profileIcon from '../assets/profile.svg'
import timetableIcon from '../assets/timetable.svg'

const volunteerTabs = [
  { id: 'activities', label: 'Activities', icon: activitiesIcon },
  { id: 'timetable', label: 'Timetable', icon: timetableIcon },
  { id: 'profile', label: 'Profile', icon: profileIcon },
]

const coordinatorTabs = [
  { id: 'activities', label: 'Activities', icon: activitiesIcon },
  { id: 'timetable', label: 'Timetable', icon: timetableIcon },
  { id: 'organisation', label: 'Organization', icon: organisationIcon },
]

function NavIcon({ src, active }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-5 ${active ? 'bg-[#0F766E]' : 'bg-[#1F2937]'}`}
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
  const tabs = role === 'coordinator' ? coordinatorTabs : volunteerTabs
  const activeId = role === 'coordinator' ? 'organisation' : 'profile'

  return (
    <nav
      aria-label="Primary"
      className="flex h-[76px] border-t border-[#E5E7EB] bg-white pb-[env(safe-area-inset-bottom)]"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId
        return (
          <div
            key={tab.id}
            className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-2 py-2.5"
          >
            {active ? <span className="absolute inset-x-0 top-0 h-0.5 bg-[#0F766E]" /> : null}
            <NavIcon src={tab.icon} active={active} />
            <span className={`text-xs leading-6 ${active ? 'text-[#0F766E]' : 'text-[#6B7280]'}`}>
              {tab.label}
            </span>
          </div>
        )
      })}
    </nav>
  )
}
