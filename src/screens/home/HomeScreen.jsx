import { useState } from 'react'
import { Calendar, Clock, Filter, FilterX, Quote, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import featuredPhoto from '../../assets/home-featured.jpg'
import { AppHeader, RoleTag } from '../../components/AppHeader.jsx'
import { PrimaryButton } from '../../components/Fields.jsx'
import { LocationLine } from '../../components/LocationLine.jsx'
import { PhoneShell } from '../../components/PhoneShell.jsx'
import { signInPath, signUpPath } from '../../lib/accounts.js'
import { causeFilters, communityVoices, filterHomeActivities, homeActivities } from './catalogue.js'
import { useStoryReel } from './storyReel.js'

function CommunityVoiceCard({ quote, name, role, organisation, avatar }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl bg-white p-3.5 shadow-sm">
      <div className="flex flex-col gap-1.5">
        <Quote size={18} className="text-[#0F766E]" aria-hidden />
        <p className="text-base leading-[26px] text-pretty text-[#374151]">{quote}</p>
      </div>
      <div className="flex items-center gap-3">
        {avatar ? (
          <img
            src={avatar}
            alt=""
            width="40"
            height="40"
            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-[#E5E7EB]"
          />
        ) : null}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {name ? <span className="text-sm font-semibold text-[#1F2937]">{name}</span> : null}
            {role ? <RoleTag>{role}</RoleTag> : null}
          </div>
          {organisation ? <p className="text-sm leading-6 text-[#6B7280]">{organisation}</p> : null}
        </div>
      </div>
    </article>
  )
}

function CommunityStories({ voices }) {
  const { index, select, placement, swipeHandlers } = useStoryReel(voices.length)

  return (
    <div className="flex flex-col gap-1">
      <div
        className="grid overflow-hidden pb-2 -mb-1 touch-pan-y"
        aria-live="polite"
        tabIndex={0}
        {...swipeHandlers}
      >
        {voices.map((voice, voiceIndex) => {
          const { translateClass, hidden, visible } = placement(voiceIndex)
          return (
            <div
              key={voice.id}
              className={`col-start-1 row-start-1 ${translateClass}`}
              style={{ visibility: hidden ? 'hidden' : 'visible' }}
              aria-hidden={visible ? undefined : true}
            >
              <CommunityVoiceCard {...voice} />
            </div>
          )
        })}
      </div>
      <div className="flex justify-center" role="group" aria-label="Community stories">
        {voices.map((voice, voiceIndex) => {
          const selected = voiceIndex === index
          return (
            <button
              key={voice.id}
              type="button"
              aria-current={selected ? 'true' : undefined}
              aria-label={`Show ${voice.name}'s story`}
              onClick={() => select(voiceIndex)}
              className="inline-flex size-11 items-center justify-center"
            >
              <span
                className={`h-2 rounded-full ${selected ? 'w-6 bg-[#0F766E]' : 'w-2 bg-[#D1D5DB]'}`}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}

function HomeActivityCard({ activity }) {
  return (
    <article className="overflow-hidden rounded-xl bg-white shadow-sm">
      <div className="h-[148px]">
        <img src={activity.photo} alt={activity.alt} className="size-full object-cover" />
      </div>
      <div className="flex flex-col gap-2 p-3.5">
        <h2 className="text-lg leading-6 font-semibold text-[#1F2937]">{activity.title}</h2>
        <LocationLine className="text-sm leading-5">{activity.district}</LocationLine>
        <div className="flex gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-2.5 py-1.5 text-sm leading-5 text-[#6B7280]">
            <Calendar size={14} className="text-[#0F766E]" strokeWidth={1.75} />
            {activity.date}
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-2.5 py-1.5 text-sm leading-5 text-[#6B7280]">
            <Clock size={14} className="text-[#0F766E]" strokeWidth={1.75} />
            {activity.time}
          </span>
        </div>
      </div>
    </article>
  )
}

export function HomeScreen() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const activities = filterHomeActivities(homeActivities, { query, cause: filter })

  return (
    <PhoneShell
      header={<AppHeader showBrand />}
      footer={
        <div className="border-t border-[#E5E7EB] bg-white px-6 pt-4 pb-[env(safe-area-inset-bottom)]">
          <div className="flex flex-col gap-3 pb-4">
            <PrimaryButton onClick={() => navigate(signInPath())}>Sign in</PrimaryButton>
            <p className="text-center text-sm leading-5 text-[#6B7280]">
              New here?{' '}
              <Link to={signUpPath('volunteer')} className="font-semibold text-[#0F766E]">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5 px-6 pt-6 pb-6">
        <section className="flex flex-col gap-6">
          <div className="h-[248px] overflow-hidden rounded-2xl">
            <img
              src={featuredPhoto}
              alt="A group of environmental volunteers gathered outdoors"
              className="size-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-[36px] leading-[42px] font-bold text-[#1F2937]">
              Small actions, brighter shores
            </h1>
            <p className="text-base leading-[22px] text-[#6B7280]">A few hours here can mean the world.</p>
          </div>
        </section>

        <div className="relative">
          <Search
            size={20}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#0F766E]"
            aria-hidden
          />
          <input
            id="home-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Gardening in Sai Kung"
            aria-label="Search activities"
            className="w-full min-w-0 rounded-lg border border-[#D1D5DB] bg-white py-1.5 pr-3 pl-10 text-base leading-[22px] text-[#374151] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter activities">
          <span className="flex size-7 shrink-0 items-center justify-center text-[#9A5B3C]">
            {filter === 'All' ? (
              <Filter size={20} strokeWidth={1.75} aria-hidden />
            ) : (
              <button
                type="button"
                onClick={() => setFilter('All')}
                aria-label="Clear filter"
                className="flex size-7 items-center justify-center text-[#9A5B3C]"
              >
                <FilterX size={20} strokeWidth={1.75} />
              </button>
            )}
          </span>
          {causeFilters.map((name) => {
            const selected = name === filter
            return (
              <button
                key={name}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(name)}
                className={`rounded-full border border-[#9A5B3C] px-2.5 py-1 text-[13px] leading-4 ${
                  selected ? 'bg-[#9A5B3C] text-white' : 'bg-[#F8F1EB] text-[#9A5B3C]'
                }`}
              >
                {name}
              </button>
            )
          })}
        </div>

        {activities.length > 0 ? (
          activities.map((activity) => <HomeActivityCard key={activity.id} activity={activity} />)
        ) : (
          <p className="text-sm leading-5 text-[#6B7280]">No activities match that search.</p>
        )}

        <section aria-label="From the community" className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">From the community</h2>
          <CommunityStories voices={communityVoices} />
        </section>

        <p className="text-center text-sm leading-5 text-[#6B7280]">
          One community for volunteers & coordinators.
        </p>
      </div>
    </PhoneShell>
  )
}
