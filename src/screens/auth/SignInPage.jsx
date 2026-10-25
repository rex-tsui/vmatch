import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import volunteersTogether from '../../assets/volunteers-together.png'
import { useAuth } from '../../auth/useAuth.js'
import { PrimaryButton, SecondaryButton, TextField } from '../../components/Fields.jsx'
import { homePath, signUpPath } from '../../lib/accounts.js'

export function SignInPage() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const session = await signIn({ email, password })
      navigate(homePath(session.role), { replace: true })
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 px-6 py-6">
      <div className="flex flex-col gap-4">
        <div className="h-[210px] w-full overflow-hidden rounded-2xl">
          <img
            src={volunteersTogether}
            alt="Volunteers together in a community garden"
            className="size-full object-cover"
          />
        </div>
        <h1 className="text-lg leading-6 font-normal text-[#1F2937]">
          Sign in to find your next way to give back.
        </h1>
        <div className="flex flex-col gap-4">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="maya.chan@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <div className="flex flex-col gap-2">
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <p className="text-right text-[15px] font-semibold leading-[18px] text-[#0F766E]">Forgot password?</p>
          </div>
        </div>
      </div>
      {error ? <p className="text-base leading-[22px] text-[#B91C1C]">{error}</p> : null}
      <div className="flex flex-col gap-3">
        <PrimaryButton type="submit" disabled={pending} aria-busy={pending}>
          {pending ? <LoaderCircle size={20} className="animate-spin" aria-hidden /> : null}
          Sign in
        </PrimaryButton>
        <SecondaryButton type="button" onClick={() => navigate(signUpPath('volunteer'))}>
          Create an account
        </SecondaryButton>
      </div>
      <p className="text-center text-sm leading-5 text-[#6B7280]">One community for volunteers & coordinators.</p>
    </form>
  )
}
