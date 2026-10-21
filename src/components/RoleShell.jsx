import { Outlet } from 'react-router-dom'
import { AppHeader, RoleTag } from './AppHeader.jsx'
import { BottomNav } from './BottomNav.jsx'
import { PhoneShell } from './PhoneShell.jsx'

export function VolunteerShell() {
  return (
    <PhoneShell
      header={<AppHeader trailing={<RoleTag>Volunteer</RoleTag>} />}
      footer={<BottomNav role="volunteer" />}
    >
      <Outlet />
    </PhoneShell>
  )
}

export function CoordinatorShell() {
  return (
    <PhoneShell
      header={<AppHeader trailing={<RoleTag>Coordinator</RoleTag>} />}
      footer={<BottomNav role="coordinator" />}
    >
      <Outlet />
    </PhoneShell>
  )
}
