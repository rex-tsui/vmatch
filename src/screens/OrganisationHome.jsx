import { Link } from 'react-router-dom'
import chevronRight from '../assets/chevron-right.svg'
import organisationLogo from '../assets/organisation-logo.png'
import { useAuth } from '../auth/useAuth.js'
import { AppHeader, RoleTag } from '../components/AppHeader.jsx'
import { BottomNav } from '../components/BottomNav.jsx'
import { PrimaryButton } from '../components/Fields.jsx'
import { PhoneShell } from '../components/PhoneShell.jsx'
import { organisationDetails } from '../lib/accounts.js'

function Detail({ title, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">{title}</h2>
      <div className="text-base leading-[22px] text-[#374151]">{children}</div>
    </div>
  )
}

export function OrganisationHome() {
  const { session } = useAuth()

  return (
    <PhoneShell
      header={<AppHeader trailing={<RoleTag>Coordinator</RoleTag>} />}
      footer={<BottomNav role="coordinator" />}
    >
      <div className="bg-white px-6 pt-2 pb-6">
        <h1 className="text-[32px] leading-[38px] font-bold text-[#1F2937]">Organization</h1>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <div className="flex min-w-0 items-center gap-4">
          <img
            src={organisationLogo}
            alt=""
            width="80"
            height="80"
            className="size-20 rounded-2xl object-cover"
          />
          <div className="min-w-0">
            <p className="text-sm text-[#6B7280]">Organization name</p>
            <p className="text-[28px] leading-[34px] font-bold break-words text-[#1F2937]">
              {session.organisationName}
            </p>
          </div>
        </div>
        <span className="w-fit rounded-full bg-[#F0FDFA] px-3 py-0.5 text-sm leading-5 text-[#115E59]">
          {organisationDetails.tagline}
        </span>
        <section className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-sm">
          <Detail title="About the organization">{organisationDetails.about}</Detail>
          <Detail title="Causes & community served">{organisationDetails.causes}</Detail>
          <Detail title="District & address">
            <p>{organisationDetails.district}</p>
            <p>{organisationDetails.address}</p>
          </Detail>
          <Detail title="Contact person">
            {session.contactPerson} · {organisationDetails.contactRole}
          </Detail>
          <Detail title="Email & phone">
            <p className="break-words">{session.email}</p>
            <p>{organisationDetails.phone}</p>
          </Detail>
        </section>
        <PrimaryButton>Edit organization</PrimaryButton>
        <Link to="/organisation/account-settings" className="flex items-center justify-between py-2">
          <span className="text-base leading-[22px] font-medium text-[#374151]">Account settings</span>
          <img src={chevronRight} alt="" width="16" height="16" />
        </Link>
      </div>
    </PhoneShell>
  )
}
