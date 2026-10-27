import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { PrimaryButton, SelectField, TextArea, TextField } from '../components/Fields.jsx'
import { Description, SectionHeading } from '../components/Section.jsx'
import { ACTIVITY_COVERS } from '../lib/activityCovers.js'
import { parseActivityInput } from '../lib/activityFormat.js'
import { CAUSES, DISTRICTS } from '../lib/vocabulary.js'

export function CreateActivity() {
  const navigate = useNavigate()
  const { session, activities: activitiesApi } = useAuth()
  const [title, setTitle] = useState('')
  const [causeId, setCauseId] = useState('')
  const [districtId, setDistrictId] = useState('')
  const [place, setPlace] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [capacity, setCapacity] = useState('')
  const [description, setDescription] = useState('')
  const [coverKey, setCoverKey] = useState('')
  const [published, setPublished] = useState(true)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const input = parseActivityInput({
        title,
        causeId,
        districtId,
        place,
        startDate,
        endDate,
        startTime,
        endTime,
        capacity,
        description,
        published,
        coverKey,
      })
      const activity = await activitiesApi.create(input, session)
      navigate(`/organisation/activities/${activity.id}`, { replace: true, state: { activity } })
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 bg-white px-6 pt-2 pb-6">
        <Link to="/organisation/activities" className="text-[#374151]" aria-label="Back to My activities">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-display text-lg font-semibold text-[#1F2937]">Create an activity</h1>
      </div>
      <form className="flex flex-col gap-5 px-6 py-6" onSubmit={onSubmit}>
        <Description>A few details can inspire someone to lend a hand.</Description>
        <SectionHeading>The essentials</SectionHeading>
        <TextField label="Activity title" value={title} onChange={(event) => setTitle(event.target.value)} required />
        <SelectField label="Cause" value={causeId} onChange={(event) => setCauseId(event.target.value)}>
          <option value="">Select a cause</option>
          {CAUSES.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="District" value={districtId} onChange={(event) => setDistrictId(event.target.value)}>
          <option value="">Select a district</option>
          {DISTRICTS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Venue / address"
          value={place}
          onChange={(event) => setPlace(event.target.value)}
          required
        />
        <div className="flex w-full min-w-0 flex-col gap-2">
          <span className="text-[15px] font-semibold leading-[18px] text-[#374151]">Cover photo</span>
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Cover photo">
            {ACTIVITY_COVERS.map((cover) => {
              const selected = coverKey === cover.id
              return (
                <label
                  key={cover.id}
                  className={`flex cursor-pointer flex-col gap-2 rounded-lg border p-2 ${
                    selected ? 'border-2 border-[#0F766E] bg-[#F0FDFA]' : 'border border-[#D1D5DB] bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="activity-cover"
                    value={cover.id}
                    checked={selected}
                    onChange={() => setCoverKey(cover.id)}
                    className="sr-only"
                  />
                  <img
                    src={cover.src}
                    alt=""
                    className="h-20 w-full rounded-md object-cover"
                    width="160"
                    height="80"
                  />
                  <span className="text-center text-sm leading-5 text-[#374151]">{cover.label}</span>
                </label>
              )
            })}
          </div>
        </div>
        <SectionHeading>When &amp; who</SectionHeading>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Start date"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            required
          />
          <TextField
            label="End date"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Start time"
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
          <TextField
            label="End time"
            type="time"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
          />
        </div>
        <TextField
          label="Number of volunteers"
          inputMode="numeric"
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          required
        />
        <label className="flex items-center gap-2.5 text-[15px] font-semibold text-[#374151]">
          <input
            type="checkbox"
            className="checkbox checkbox-sm rounded border-[#D1D5DB] [--chkbg:#0F766E] [--chkfg:white]"
            checked={published}
            onChange={(event) => setPublished(event.target.checked)}
          />
          Open for applications
        </label>
        <p className="text-sm leading-5 text-[#6B7280]">When on, volunteers can apply.</p>
        <TextArea
          label="Description & volunteer duties"
          rows={5}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </PrimaryButton>
      </form>
    </>
  )
}
