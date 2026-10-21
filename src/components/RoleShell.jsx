import { Outlet } from 'react-router-dom'
import { AppHeader, RoleTag } from './AppHeader.jsx'
import { BottomNav } from './BottomNav.jsx'
import { PageTitleProvider } from './PageTitle.jsx'
import { PhoneShell } from './PhoneShell.jsx'

export function VolunteerShell() {
  return (
    <PageTitleProvider>
      <PhoneShell
        header={<AppHeader trailing={<RoleTag>Volunteer</RoleTag>} />}
        footer={<BottomNav role="volunteer" />}
      >
        <Outlet />
      </PhoneShell>
    </PageTitleProvider>
  )
}

export function CoordinatorShell() {
  return (
    <PageTitleProvider>
      <PhoneShell
        header={<AppHeader trailing={<RoleTag>Coordinator</RoleTag>} />}
        footer={<BottomNav role="coordinator" />}
      >
        <Outlet />
      </PhoneShell>
    </PageTitleProvider>
  )
}
