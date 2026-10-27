import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthContext.jsx'
import { AppRoutes } from '../App.jsx'
import { createLocalAccounts } from '../lib/accounts.js'

function memoryStorage(sessionId) {
  const data = new Map()
  if (sessionId) {
    data.set('vmatch.session', sessionId)
  }
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  }
}

function LocationProbe() {
  const { pathname } = useLocation()
  return <div data-testid="location">{pathname}</div>
}

function renderAt(path, sessionId) {
  const accounts = createLocalAccounts(memoryStorage(sessionId))
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider accounts={accounts}>
        <LocationProbe />
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
})

describe('role guard', () => {
  it('sends a signed-out person to volunteer sign-in', async () => {
    renderAt('/volunteer/profile')
    expect(
      await screen.findByRole('heading', { name: /Sign in to find your next way to give back/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('Vmatch')).toBeInTheDocument()
  })

  it('sends an existing session away from sign-up', async () => {
    renderAt('/volunteer/sign-up', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Sign up for/i })).not.toBeInTheDocument()
  })

  it('shows the brand name on sign-up', async () => {
    renderAt('/volunteer/sign-up')
    expect(await screen.findByRole('heading', { name: /Sign up for/i })).toBeInTheDocument()
    expect(screen.getByText('Vmatch')).toBeInTheDocument()
  })

  it('returns to sign-in from the header on sign-up', async () => {
    renderAt('/volunteer/sign-up')
    expect(await screen.findByRole('heading', { name: /Sign up for/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Sign in' }))
    expect(
      await screen.findByRole('heading', { name: /Sign in to find your next way to give back/i }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/sign-in')
  })

  it('swaps the role fields when the other role is chosen', async () => {
    renderAt('/volunteer/sign-up')
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Maya Chan' } })
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    fireEvent.click(screen.getByRole('button', { name: /Coordinator/ }))
    expect(screen.getByTestId('location')).toHaveTextContent('/coordinator/sign-up')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByLabelText('Organization name')).toBeEnabled()
    expect(screen.getByLabelText('Contact person')).toBeEnabled()
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    fireEvent.click(screen.getByRole('button', { name: /Volunteer/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByLabelText('Full name')).toBeEnabled()
    expect(screen.getByLabelText('Full name')).toHaveValue('Maya Chan')
    expect(screen.queryByLabelText('Organization name')).not.toBeInTheDocument()
  })

  it('keeps a volunteer on My profile', async () => {
    renderAt('/volunteer/profile', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.getByText('Maya Chan')).toBeInTheDocument()
    expect(screen.queryByText('Vmatch')).not.toBeInTheDocument()
  })

  it('sends a volunteer away from Organization', async () => {
    renderAt('/organisation', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
  })

  it('sends a coordinator away from My profile', async () => {
    renderAt('/volunteer/profile', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(screen.getByText('Neighbourhood Collective')).toBeInTheDocument()
  })

  it('signs a volunteer out to the sign-in screen', async () => {
    renderAt('/volunteer/account-settings', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'Account settings' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete account' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(
      await screen.findByRole('heading', { name: /Sign in to find your next way to give back/i }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/sign-in')
  })

  it('signs a coordinator out to volunteer sign-in', async () => {
    renderAt('/organisation/account-settings', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Account settings' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(
      await screen.findByRole('heading', { name: /Sign in to find your next way to give back/i }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/sign-in')
  })

  it('shows the organization delete label for a coordinator', async () => {
    renderAt('/organisation/account-settings', 'coordinator-neighbourhood')
    expect(await screen.findByRole('button', { name: 'Delete organization' })).toBeInTheDocument()
  })

  it('sends a volunteer away from coordinator account settings', async () => {
    renderAt('/organisation/account-settings', 'volunteer-maya')
    expect(await screen.findByText('Maya Chan')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete organization' })).not.toBeInTheDocument()
  })
})
