import { useNavigate } from 'react-router-dom'
import organisationLogo from '../assets/organisation-logo.png'
import { useAuth } from '../auth/useAuth.js'
import { PrimaryButton } from '../components/Fields.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { dottedList, listItems } from '../lib/accounts.js'

function Detail({ title, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">{title}</h2>
      <div className="text-base leading-[22px] text-[#374151]">{children}</div>
    </div>
  )
}

export function OrganisationHome() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const email = session.contactEmail || session.email

  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle settingsHref="/organisation/account-settings">Organization</PageTitle>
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
            {session.yearFounded ? (
              <p className="text-sm text-[#0F766E]">Since {session.yearFounded}</p>
            ) : null}
          </div>
        </div>
        <section className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-sm">
          <Detail title="About the organization">{session.organisationAbout}</Detail>
          <div className="flex flex-col gap-2.5">
            <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Causes</h2>
            <div className="flex flex-wrap gap-2">
              {listItems(session.organisationCauses).map((cause) => (
                <span
                  key={cause}
                  className="rounded-full bg-[#F8F1EB] px-3 py-0.5 text-sm leading-5 text-[#9A5B3C]"
                >
                  {cause}
                </span>
              ))}
            </div>
          </div>
          <Detail title="Community served">{dottedList(session.community)}</Detail>
          <Detail title="District">{session.district}</Detail>
          <Detail title="Address">
            <span className="select-text">{session.address}</span>
          </Detail>
          <Detail title="Contact person">{session.contactPerson}</Detail>
          <Detail title="Email & phone">
            <p className="select-text break-words">{email}</p>
            <p className="select-text">{session.phone}</p>
          </Detail>
        </section>
        <PrimaryButton onClick={() => navigate('/organisation/edit')}>Edit organization</PrimaryButton>
      </div>
    </>
  )
}
