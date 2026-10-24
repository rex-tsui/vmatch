import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import organisationLogo from '../assets/organisation-logo.png'
import { useAuth } from '../auth/useAuth.js'
import { PrimaryButton, TextArea, TextField } from '../components/Fields.jsx'
import { commaList } from '../lib/accounts.js'

export function EditOrganisation() {
  const navigate = useNavigate()
  const { session, updateOrganisation } = useAuth()
  const [organisationName, setOrganisationName] = useState(session.organisationName)
  const [yearFounded, setYearFounded] = useState(session.yearFounded)
  const [organisationCauses, setOrganisationCauses] = useState(() => commaList(session.organisationCauses))
  const [community, setCommunity] = useState(() => commaList(session.community))
  const [district, setDistrict] = useState(session.district)
  const [address, setAddress] = useState(session.address)
  const [contactPerson, setContactPerson] = useState(session.contactPerson)
  const [contactEmail, setContactEmail] = useState(session.contactEmail || session.email)
  const [phone, setPhone] = useState(session.phone)
  const [organisationAbout, setOrganisationAbout] = useState(session.organisationAbout)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      await updateOrganisation({
        organisationName,
        yearFounded,
        organisationCauses,
        community,
        district,
        address,
        contactPerson,
        contactEmail,
        phone,
        organisationAbout,
      })
      navigate('/organisation', { replace: true })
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
          <Link to="/organisation" aria-label="Back" className="flex size-5 items-center justify-center">
            <ArrowLeft size={20} className="text-[#1F2937]" />
          </Link>
          <h1 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Edit organization</h1>
        </div>
      </header>
      <form onSubmit={onSubmit} className="flex flex-col gap-5 px-6 py-6">
        <p className="text-sm leading-5 text-[#6B7280]">Help volunteers get to know your community.</p>
        <img src={organisationLogo} alt="" width="80" height="80" className="size-20 rounded-2xl object-cover" />
        <TextField
          label="Organization name"
          autoComplete="organization"
          value={organisationName}
          onChange={(event) => setOrganisationName(event.target.value)}
          required
        />
        <div className="flex flex-col gap-1">
          <TextField
            label="Year founded"
            inputMode="numeric"
            value={yearFounded}
            onChange={(event) => setYearFounded(event.target.value)}
          />
          <p className="text-xs leading-4 text-[#6B7280]">Optional.</p>
        </div>
        <TextField
          label="Causes"
          placeholder="Food security, Environment"
          value={organisationCauses}
          onChange={(event) => setOrganisationCauses(event.target.value)}
        />
        <TextField
          label="Community served"
          placeholder="Local families, Older adults"
          value={community}
          onChange={(event) => setCommunity(event.target.value)}
        />
        <TextField label="District" value={district} onChange={(event) => setDistrict(event.target.value)} />
        <TextField label="Address" autoComplete="street-address" value={address} onChange={(event) => setAddress(event.target.value)} />
        <TextField
          label="Contact person"
          autoComplete="name"
          value={contactPerson}
          onChange={(event) => setContactPerson(event.target.value)}
          required
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={contactEmail}
          onChange={(event) => setContactEmail(event.target.value)}
        />
        <TextField label="Phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
        <TextArea
          label="About the organization"
          value={organisationAbout}
          onChange={(event) => setOrganisationAbout(event.target.value)}
        />
        {error ? <p className="text-base leading-[22px] text-[#B91C1C]">{error}</p> : null}
        <PrimaryButton type="submit" disabled={pending}>
          Save
        </PrimaryButton>
      </form>
    </>
  )
}
