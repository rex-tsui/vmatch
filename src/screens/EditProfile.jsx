import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import profilePhoto from '../assets/profile-photo.png'
import { useAuth } from '../auth/useAuth.js'
import { PrimaryButton, TextArea, TextField } from '../components/Fields.jsx'
import { commaList } from '../lib/accounts.js'

export function EditProfile() {
  const navigate = useNavigate()
  const { session, updateProfile } = useAuth()
  const [fullName, setFullName] = useState(session.fullName)
  const [districts, setDistricts] = useState(() => commaList(session.districts))
  const [causes, setCauses] = useState(() => commaList(session.causes))
  const [skills, setSkills] = useState(() => commaList(session.skills))
  const [languages, setLanguages] = useState(() => commaList(session.languages))
  const [days, setDays] = useState(() => commaList(session.days))
  const [timeOfDay, setTimeOfDay] = useState(() => commaList(session.timeOfDay))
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
        districts,
        causes,
        skills,
        languages,
        days,
        timeOfDay,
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
        <TextField
          label="Preferred districts"
          placeholder="Sham Shui Po, Kowloon City"
          value={districts}
          onChange={(event) => setDistricts(event.target.value)}
        />
        <TextField
          label="Causes of interest"
          placeholder="Food security, Environment"
          value={causes}
          onChange={(event) => setCauses(event.target.value)}
        />
        <TextField
          label="Skills"
          placeholder="Food preparation, First aid"
          value={skills}
          onChange={(event) => setSkills(event.target.value)}
        />
        <TextField
          label="Languages"
          placeholder="Cantonese, English"
          value={languages}
          onChange={(event) => setLanguages(event.target.value)}
        />
        <TextField
          label="Days"
          placeholder="Saturday, Sunday"
          value={days}
          onChange={(event) => setDays(event.target.value)}
        />
        <TextField
          label="Time of day"
          placeholder="Morning, Afternoon"
          value={timeOfDay}
          onChange={(event) => setTimeOfDay(event.target.value)}
        />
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
