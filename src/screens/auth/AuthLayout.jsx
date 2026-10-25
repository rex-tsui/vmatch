import { Home, LogIn } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { AppHeader } from '../../components/AppHeader.jsx'
import { PhoneShell } from '../../components/PhoneShell.jsx'
import { signInPath } from '../../lib/accounts.js'

const emptyDraft = {
  fullName: '',
  organisationName: '',
  contactPerson: '',
  email: '',
  password: '',
  confirmPassword: '',
}

function isGuestAuthPath(pathname) {
  return pathname === '/sign-in' || pathname === '/volunteer/sign-up' || pathname === '/coordinator/sign-up'
}

export function AuthLayout() {
  const { pathname } = useLocation()
  const onSignUp = pathname.endsWith('/sign-up')
  const [draft, setDraft] = useState(emptyDraft)

  if (!isGuestAuthPath(pathname)) {
    return <Navigate to={signInPath()} replace />
  }

  return (
    <PhoneShell
      header={
        <AppHeader
          showBrand
          trailing={
            onSignUp ? (
              <Link
                to={signInPath()}
                aria-label="Sign in"
                className="flex size-6 shrink-0 items-center justify-center"
              >
                <LogIn size={24} strokeWidth={1.75} className="text-[#1F2937]" />
              </Link>
            ) : (
              <Link to="/" aria-label="Browse home" className="flex size-6 shrink-0 items-center justify-center">
                <Home size={24} strokeWidth={1.75} className="text-[#1F2937]" />
              </Link>
            )
          }
        />
      }
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Outlet context={{ draft, onDraftChange: setDraft }} />
      </div>
    </PhoneShell>
  )
}
