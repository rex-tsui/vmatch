import { Link } from 'react-router-dom'
import calendarDays from '../assets/calendar-days.svg'
import chevronRight from '../assets/chevron-right.svg'
import profilePhoto from '../assets/profile-photo.png'
import { AppHeader, RoleTag } from '../components/AppHeader.jsx'
import { BottomNav } from '../components/BottomNav.jsx'
import { PrimaryButton } from '../components/Fields.jsx'
import { PhoneShell } from '../components/PhoneShell.jsx'
import { profileDetails } from '../lib/accounts.js'
import { useAuth } from '../auth/useAuth.js'

function Detail({ title, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">{title}</h2>
      <div className="text-base leading-[22px] text-[#374151]">{children}</div>
    </div>
  )
}

export function VolunteerProfile() {
  const { session } = useAuth()

  return (
    <PhoneShell
      header={<AppHeader trailing={<RoleTag>Volunteer</RoleTag>} />}
      footer={<BottomNav role="volunteer" />}
    >
      <div className="bg-white px-6 pt-2 pb-6">
        <h1 className="text-[32px] leading-[38px] font-bold text-[#1F2937]">My profile</h1>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <div className="flex min-w-0 items-center gap-4">
          <img
            src={profilePhoto}
            alt=""
            width="80"
            height="80"
            className="size-20 rounded-full object-cover"
          />
          <div className="min-w-0">
            <p className="text-sm text-[#6B7280]">Name</p>
            <p className="text-[28px] leading-[34px] font-bold break-words text-[#1F2937]">{session.fullName}</p>
            <p className="text-sm text-[#0F766E]">{profileDetails.membership}</p>
          </div>
        </div>
        <section className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-sm">
          <Detail title="Preferred districts">{profileDetails.districts}</Detail>
          <Detail title="About me">{profileDetails.about}</Detail>
          <div className="flex flex-col gap-2.5">
            <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Causes of interest</h2>
            <div className="flex flex-wrap gap-2">
              {profileDetails.causes.map((cause) => (
                <span
                  key={cause}
                  className="rounded-full bg-[#F8F1EB] px-3 py-0.5 text-sm leading-5 text-[#9A5B3C]"
                >
                  {cause}
                </span>
              ))}
            </div>
          </div>
          <Detail title="Skills & languages">{profileDetails.skills}</Detail>
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Availability</h2>
            <p className="flex items-center gap-2 text-base leading-[22px] text-[#374151]">
              <img src={calendarDays} alt="" width="18" height="18" />
              {profileDetails.availability}
            </p>
          </div>
          <Detail title="Volunteering experience">{profileDetails.experience}</Detail>
        </section>
        <PrimaryButton>Edit profile</PrimaryButton>
        <Link to="/volunteer/account-settings" className="flex h-12 items-center justify-between py-2">
          <span className="text-base leading-[22px] font-medium text-[#374151]">Account settings</span>
          <img src={chevronRight} alt="" width="16" height="16" />
        </Link>
      </div>
    </PhoneShell>
  )
}
