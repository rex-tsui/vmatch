import { Building2, HandHeart, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import { RoleTag } from '../../components/AppHeader.jsx'
import { PrimaryButton, SecondaryButton, TextField } from '../../components/Fields.jsx'
import { editPath, signUpPath } from '../../lib/accounts.js'

function RoleCard({ selected, icon, label, description, onSelect }) {
  const Glyph = icon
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
        <Glyph size={24} className="text-[#0F766E]" />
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

export function SignUpPage({ role }) {
  const navigate = useNavigate()
  const { draft, onDraftChange } = useOutletContext()
  const { signUp } = useAuth()
  const [step, setStep] = useState(1)
  const [slideDirection, setSlideDirection] = useState('forward')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (role !== 'volunteer' && role !== 'coordinator') {
    return <Navigate to="/volunteer/sign-up" replace />
  }

  const roleLabel = role === 'coordinator' ? 'Coordinator' : 'Volunteer'
  const RoleIcon = role === 'coordinator' ? Building2 : HandHeart

  function patchDraft(updates) {
    onDraftChange({ ...draft, ...updates })
  }

  function chooseRole(nextRole) {
    if (nextRole === role) {
      return
    }
    navigate(signUpPath(nextRole))
  }

  function goToDetails() {
    setSlideDirection('forward')
    setStep(2)
  }

  function goToRole() {
    setSlideDirection('back')
    setStep(1)
    setError('')
  }

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const session = await signUp({
        role,
        fullName: draft.fullName,
        organisationName: draft.organisationName,
        contactPerson: draft.contactPerson,
        email: draft.email,
        password: draft.password,
        confirmPassword: draft.confirmPassword,
      })
      navigate(editPath(session.role), { replace: true })
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col px-6 py-6">
      <div className="signup-step-viewport min-h-0 flex-1">
        <div className="signup-step-track" data-step={step} data-direction={slideDirection}>
          <div className="signup-step-panel flex flex-col gap-6" aria-hidden={step !== 1} inert={step !== 1}>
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
                  icon={HandHeart}
                  label="Volunteer"
                  description="I want to lend a hand."
                  onSelect={() => chooseRole('volunteer')}
                />
                <RoleCard
                  selected={role === 'coordinator'}
                  icon={Building2}
                  label="Coordinator"
                  description="I organise activities."
                  onSelect={() => chooseRole('coordinator')}
                />
              </div>
            </div>
            <PrimaryButton type="button" onClick={goToDetails}>
              Continue
            </PrimaryButton>
          </div>

          <div className="signup-step-panel flex flex-col gap-4" aria-hidden={step !== 2} inert={step !== 2}>
            <h1 className="text-lg leading-6 font-normal text-[#1F2937]">A few details to get started.</h1>
            <div className="flex items-center gap-2">
              <span className="text-base leading-[22px] text-[#6B7280]">Signing up as</span>
              <RoleTag>
                <RoleIcon size={16} className="shrink-0 text-[#0F766E]" aria-hidden />
                {roleLabel}
              </RoleTag>
            </div>
            <div className="flex flex-col gap-3">
              {role === 'volunteer' ? (
                <TextField
                  compact
                  label="Full name"
                  autoComplete="name"
                  placeholder="Maya Chan"
                  value={draft.fullName}
                  onChange={(event) => patchDraft({ fullName: event.target.value })}
                  required
                />
              ) : (
                <>
                  <TextField
                    compact
                    label="Organization name"
                    placeholder="Neighbourhood Collective"
                    value={draft.organisationName}
                    onChange={(event) => patchDraft({ organisationName: event.target.value })}
                    required
                  />
                  <TextField
                    compact
                    label="Contact person"
                    autoComplete="name"
                    placeholder="Alex Wong"
                    value={draft.contactPerson}
                    onChange={(event) => patchDraft({ contactPerson: event.target.value })}
                    required
                  />
                </>
              )}
              <TextField
                compact
                data-testid="sign-up-email"
                label="Email"
                type="email"
                autoComplete="email"
                placeholder={role === 'coordinator' ? 'hello@neighbourhood.hk' : 'maya.chan@email.com'}
                value={draft.email}
                onChange={(event) => patchDraft({ email: event.target.value })}
                required
              />
              <TextField
                compact
                data-testid="sign-up-password"
                label="Password"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••••••"
                value={draft.password}
                onChange={(event) => patchDraft({ password: event.target.value })}
                required
              />
              <TextField
                compact
                data-testid="sign-up-confirm-password"
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••••••"
                value={draft.confirmPassword}
                onChange={(event) => patchDraft({ confirmPassword: event.target.value })}
                required
              />
            </div>
            {error ? <p className="text-base leading-[22px] text-[#B91C1C]">{error}</p> : null}
            <div className="flex flex-col gap-3">
              <PrimaryButton type="submit" disabled={pending} aria-busy={pending}>
                {pending ? <LoaderCircle size={20} className="animate-spin" aria-hidden /> : null}
                Create account
              </PrimaryButton>
              <SecondaryButton type="button" onClick={goToRole}>
                Back
              </SecondaryButton>
            </div>
            <p className="text-center text-sm leading-5 text-[#6B7280]">
              By joining, you agree to our Terms of service
              <br />
              and Privacy policy.
            </p>
          </div>
        </div>
      </div>
    </form>
  )
}
