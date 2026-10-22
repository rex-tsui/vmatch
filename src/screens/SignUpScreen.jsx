import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import building from '../assets/building-2.svg'
import handHeart from '../assets/hand-heart.svg'
import logIn from '../assets/log-in.svg'
import { useAuth } from '../auth/useAuth.js'
import { AppHeader } from '../components/AppHeader.jsx'
import { PrimaryButton, TextField } from '../components/Fields.jsx'
import { PhoneShell } from '../components/PhoneShell.jsx'
import { homePath, signInPath, signUpPath } from '../lib/accounts.js'

function RoleCard({ selected, icon, label, description, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl p-3.5 text-left ${
        selected ? 'border-2 border-[#0F766E] bg-[#F0FDFA]' : 'border border-[#D1D5DB] bg-white'
      }`}
    >
      <span className="flex items-center justify-between">
        <img src={icon} alt="" width="24" height="24" />
        <span
          className={`flex size-6 items-center justify-center rounded-full border ${
            selected ? 'border-[#1F2937]' : 'border-[#E5E7EB] bg-white'
          }`}
        >
          {selected ? <span className="size-5 rounded-full bg-[#1F2937]" /> : null}
        </span>
      </span>
      <span className="text-base font-semibold text-[#1F2937]">{label}</span>
      <span className="text-sm leading-5 text-[#6B7280]">{description}</span>
    </button>
  )
}

export function SignUpScreen({ role }) {
  const navigate = useNavigate()
  const location = useLocation()
  const draft = location.state ?? {}
  const { signUp } = useAuth()
  const [fullName, setFullName] = useState(draft.fullName ?? '')
  const [organisationName, setOrganisationName] = useState(draft.organisationName ?? '')
  const [contactPerson, setContactPerson] = useState(draft.contactPerson ?? '')
  const [email, setEmail] = useState(draft.email ?? '')
  const [password, setPassword] = useState(draft.password ?? '')
  const [confirmPassword, setConfirmPassword] = useState(draft.confirmPassword ?? '')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function chooseRole(nextRole) {
    if (nextRole === role) {
      return
    }
    navigate(signUpPath(nextRole), {
      state: { fullName, organisationName, contactPerson, email, password, confirmPassword },
    })
  }

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const session = await signUp({
        role,
        fullName,
        organisationName,
        contactPerson,
        email,
        password,
        confirmPassword,
      })
      navigate(homePath(session.role), { replace: true })
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <PhoneShell
      header={
        <AppHeader
          showBrand
          trailing={
            <Link
              to={signInPath(role)}
              aria-label="Sign in"
              className="flex size-6 shrink-0 items-center justify-center"
            >
              <img src={logIn} alt="" width="24" height="24" />
            </Link>
          }
        />
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-6 px-6 py-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-[family-name:var(--font-display)] text-[36px] leading-[42px] font-bold text-[#1F2937]">
            Sign up for
            <br />
            something good.
          </h1>
          <p className="text-base leading-[22px] text-[#6B7280]">Join your neighbours. Make a difference.</p>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold leading-[22px] text-[#1F2937]">Choose your role</h2>
          <div className="flex gap-3">
            <RoleCard
              selected={role === 'volunteer'}
              icon={handHeart}
              label="Volunteer"
              description="I want to lend a hand."
              onSelect={() => chooseRole('volunteer')}
            />
            <RoleCard
              selected={role === 'coordinator'}
              icon={building}
              label="Coordinator"
              description="I organise activities."
              onSelect={() => chooseRole('coordinator')}
            />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          {role === 'volunteer' ? (
            <TextField
              label="Full name"
              autoComplete="name"
              placeholder="Maya Chan"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
          ) : (
            <>
              <TextField
                label="Organization name"
                placeholder="Neighbourhood Collective"
                value={organisationName}
                onChange={(event) => setOrganisationName(event.target.value)}
                required
              />
              <TextField
                label="Contact person"
                autoComplete="name"
                placeholder="Alex Wong"
                value={contactPerson}
                onChange={(event) => setContactPerson(event.target.value)}
                required
              />
            </>
          )}
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder={role === 'coordinator' ? 'hello@neighbourhood.hk' : 'maya.chan@email.com'}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <TextField
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••••••"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>
        {error ? <p className="text-base leading-[22px] text-[#B91C1C]">{error}</p> : null}
        <PrimaryButton type="submit" disabled={pending}>
          Create account
        </PrimaryButton>
        <p className="text-center text-sm leading-5 text-[#6B7280]">
          By joining, you agree to our Terms of service
          <br />
          and Privacy policy.
        </p>
      </form>
    </PhoneShell>
  )
}
