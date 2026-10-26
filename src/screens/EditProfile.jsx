import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import profilePhoto from '../assets/profile-photo.png'
import { useAuth } from '../auth/useAuth.js'
import { MultiSelectField, PrimaryButton, TextArea, TextField } from '../components/Fields.jsx'
import {
  CAUSES,
  DISTRICTS,
  LANGUAGES,
  normalizeIdList,
  SKILLS,
  TIMES_OF_DAY,
  WEEKDAYS,
} from '../lib/vocabulary.js'

export function EditProfile() {
  const navigate = useNavigate()
  const { session, updateProfile } = useAuth()
  const [fullName, setFullName] = useState(session.fullName)
  const [causeIds, setCauseIds] = useState(() => normalizeIdList(session.causeIds))
  const [districtIds, setDistrictIds] = useState(() => normalizeIdList(session.districtIds))
  const [skillIds, setSkillIds] = useState(() => normalizeIdList(session.skillIds))
  const [languageIds, setLanguageIds] = useState(() => normalizeIdList(session.languageIds))
  const [weekdayIds, setWeekdayIds] = useState(() => normalizeIdList(session.weekdayIds))
  const [timeOfDayIds, setTimeOfDayIds] = useState(() => normalizeIdList(session.timeOfDayIds))
  const [about, setAbout] = useState(session.about)
  const [experience, setExperience] = useState(session.experience)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      await updateProfile({
        fullName,
        causeIds,
        districtIds,
        skillIds,
        languageIds,
        weekdayIds,
        timeOfDayIds,
        about,
        experience,
      })
      navigate('/volunteer/profile', { replace: true })
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <header className="sticky top-0 z-10 bg-white">
        <div className="flex items-center gap-3 px-6 py-4">
          <Link to="/volunteer/profile" aria-label="Back" className="flex size-5 items-center justify-center">
            <ArrowLeft size={20} className="text-[#1F2937]" />
          </Link>
          <h1 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Edit profile</h1>
        </div>
      </header>
      <form onSubmit={onSubmit} className="flex flex-col gap-5 px-6 py-6">
        <p className="text-sm leading-5 text-[#6B7280]">Let coordinators know what makes you, you.</p>
        <img src={profilePhoto} alt="" width="80" height="80" className="size-20 rounded-full object-cover" />
        <TextField label="Full name" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required />
        <MultiSelectField label="Preferred districts" options={DISTRICTS} value={districtIds} onChange={setDistrictIds} />
        <MultiSelectField label="Causes of interest" options={CAUSES} value={causeIds} onChange={setCauseIds} />
        <MultiSelectField label="Skills" options={SKILLS} value={skillIds} onChange={setSkillIds} />
        <MultiSelectField label="Languages" options={LANGUAGES} value={languageIds} onChange={setLanguageIds} />
        <MultiSelectField label="Days" options={WEEKDAYS} value={weekdayIds} onChange={setWeekdayIds} />
        <MultiSelectField label="Time of day" options={TIMES_OF_DAY} value={timeOfDayIds} onChange={setTimeOfDayIds} />
        <TextArea label="About me" value={about} onChange={(event) => setAbout(event.target.value)} />
        <TextArea
          label="Volunteering experience"
          value={experience}
          onChange={(event) => setExperience(event.target.value)}
        />
        {error ? <p className="text-base leading-[22px] text-[#B91C1C]">{error}</p> : null}
        <PrimaryButton type="submit" disabled={pending}>
          Save
        </PrimaryButton>
      </form>
    </>
  )
}
