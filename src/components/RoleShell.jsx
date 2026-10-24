import { Outlet, useLocation } from 'react-router-dom'
import { AppHeader, RoleTag } from './AppHeader.jsx'
import { BottomNav } from './BottomNav.jsx'
import { PageTitleProvider } from './PageTitle.jsx'
import { PhoneShell } from './PhoneShell.jsx'

function editing(pathname) {
  return pathname.endsWith('/edit')
}

export function VolunteerShell() {
  const { pathname } = useLocation()
  return (
    <PageTitleProvider>
      <PhoneShell
        header={editing(pathname) ? null : <AppHeader trailing={<RoleTag>Volunteer</RoleTag>} />}
        footer={<BottomNav role="volunteer" />}
      >
        <Outlet />
      </PhoneShell>
    </PageTitleProvider>
  )
}

export function CoordinatorShell() {
  const { pathname } = useLocation()
  return (
    <PageTitleProvider>
      <PhoneShell
        header={editing(pathname) ? null : <AppHeader trailing={<RoleTag>Coordinator</RoleTag>} />}
        footer={<BottomNav role="coordinator" />}
      >
        <Outlet />
      </PhoneShell>
    </PageTitleProvider>
  )
}
