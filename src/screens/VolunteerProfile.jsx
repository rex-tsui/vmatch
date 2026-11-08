import { useNavigate } from 'react-router-dom'
import profilePhoto from '../assets/profile-photo.png'
import { useAuth } from '../auth/useAuth.js'
import { PrimaryButton, SecondaryButton } from '../components/Fields.jsx'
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

function CauseTags({ items }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Causes of interest</h2>
      <div className="flex flex-wrap gap-2">
        {listItems(items).map((cause) => (
          <span key={cause} className="rounded-full bg-[#F8F1EB] px-3 py-0.5 text-sm leading-5 text-[#9A5B3C]">
            {cause}
          </span>
        ))}
      </div>
    </div>
  )
}

export function VolunteerProfile() {
  const navigate = useNavigate()
  const { session } = useAuth()

  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle settingsHref="/volunteer/account-settings">My profile</PageTitle>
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
            {session.memberSince ? (
              <p className="text-sm text-[#0F766E]">Member since {session.memberSince}</p>
            ) : null}
          </div>
        </div>
        <PrimaryButton onClick={() => navigate('/volunteer/profile/edit')}>Edit profile</PrimaryButton>
        <section className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-sm">
          <Detail title="About me">{session.about}</Detail>
          <Detail title="Preferred districts">{dottedList(session.districts)}</Detail>
          <CauseTags items={session.causes} />
          <Detail title="Skills">{dottedList(session.skills)}</Detail>
          <Detail title="Languages">{dottedList(session.languages)}</Detail>
          <Detail title="Days">{dottedList(session.days)}</Detail>
          <Detail title="Time of day">{dottedList(session.timeOfDay)}</Detail>
          <Detail title="Volunteering experience">{session.experience}</Detail>
        </section>
        <SecondaryButton onClick={() => navigate('/volunteer/feedback')}>
          Feedback
        </SecondaryButton>
        <SecondaryButton onClick={() => navigate('/volunteer/feedback/review')}>
          View / Edit feedback
        </SecondaryButton>
      </div>
    </>
  )
}
