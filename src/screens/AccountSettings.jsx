import { Link, useNavigate } from 'react-router-dom'
import arrowLeft from '../assets/arrow-left.svg'
import { useAuth } from '../auth/useAuth.js'
import { SecondaryButton } from '../components/Fields.jsx'
import { PhoneShell } from '../components/PhoneShell.jsx'
import { homePath } from '../lib/accounts.js'

const copy = {
  volunteer: {
    intro: 'Sign out of this device, or delete your account.',
    warning: 'Deleting your account removes your profile and cannot be undone.',
    deleteLabel: 'Delete account',
  },
  coordinator: {
    intro: 'Sign out of this device, or delete this organization.',
    warning:
      'Deleting the organization removes its activities and applicant records. This cannot be undone.',
    deleteLabel: 'Delete organization',
  },
}

export function AccountSettings({ role }) {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const text = copy[role]

  async function onSignOut() {
    await signOut()
    navigate('/volunteer/sign-in', { replace: true })
  }

  return (
    <PhoneShell
      header={
        <header className="sticky top-0 z-10 bg-white pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-3 px-6 py-4">
            <Link to={homePath(role)} aria-label="Back" className="flex size-5 items-center justify-center">
              <img src={arrowLeft} alt="" width="20" height="20" />
            </Link>
            <h1 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Account settings</h1>
          </div>
        </header>
      }
    >
      <div className="flex flex-col gap-4 px-6 py-6">
        <p className="text-base leading-[22px] text-[#6B7280]">{text.intro}</p>
        <SecondaryButton onClick={onSignOut}>Sign out</SecondaryButton>
        <div className="flex flex-col gap-4 pt-4">
          <div className="h-px bg-[#E5E7EB]" />
          <p className="text-base leading-[22px] text-[#6B7280]">{text.warning}</p>
          <button
            type="button"
            className="w-full rounded-lg border border-[#DC2626] bg-white px-4 py-3.5 text-base leading-[22px] font-medium text-[#DC2626]"
          >
            {text.deleteLabel}
          </button>
        </div>
      </div>
    </PhoneShell>
  )
}
