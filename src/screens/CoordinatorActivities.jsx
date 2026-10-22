import { ActivityCard } from '../components/ActivityCard.jsx'
import { CountBadge } from '../components/AppHeader.jsx'
import { PrimaryButton } from '../components/Fields.jsx'
import { PageTitle } from '../components/PageTitle.jsx'
import { Description, SectionHeading } from '../components/Section.jsx'
import { publishedActivities } from '../lib/activities.js'

export function CoordinatorActivities() {
  return (
    <>
      <div className="bg-white px-6 pt-2 pb-6">
        <PageTitle filter>My activities</PageTitle>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6">
        <Description>Bring people together. Keep good growing.</Description>
        <PrimaryButton>Add activity</PrimaryButton>
        <div className="flex items-center justify-between gap-3">
          <SectionHeading className="min-w-0 flex-1">Your activities</SectionHeading>
          <CountBadge>{publishedActivities.length}</CountBadge>
        </div>
        <div className="flex flex-col gap-3.5">
          {publishedActivities.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} showApplicants />
          ))}
        </div>
      </div>
    </>
  )
}
