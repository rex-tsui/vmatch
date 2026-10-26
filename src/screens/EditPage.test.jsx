import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { AuthProvider } from '../auth/AuthContext.jsx'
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

describe('edit your page', () => {
  it('saves a volunteer profile and shows it on My profile', async () => {
    renderAt('/volunteer/profile', 'volunteer-maya')
    fireEvent.click(await screen.findByRole('button', { name: 'Edit profile' }))
    expect(await screen.findByRole('heading', { name: 'Edit profile' })).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveValue('Maya Chan')
    expect(screen.getByRole('checkbox', { name: 'Sham Shui Po' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Kowloon City' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Cantonese' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'English' })).toBeChecked()
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Maya Lee' } })
    fireEvent.click(screen.getByRole('checkbox', { name: 'First aid' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.getByText('Maya Lee')).toBeInTheDocument()
    expect(screen.getByText('Food preparation · First aid')).toBeInTheDocument()
    expect(screen.getByText('Sham Shui Po · Kowloon City')).toBeInTheDocument()
    expect(screen.getByText('Member since 2024')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/volunteer/profile')
  })

  it('saves an organization and shows the cause tags', async () => {
    renderAt('/organisation', 'coordinator-neighbourhood')
    expect(await screen.findByText('Since 2018')).toBeInTheDocument()
    expect(screen.getByText('Local families · Older adults')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit organization' }))
    expect(await screen.findByRole('heading', { name: 'Edit organization' })).toBeInTheDocument()
    expect(screen.getByLabelText('Causes')).toHaveValue('Food security, Environment')
    expect(screen.getByLabelText('Community served')).toHaveValue('Local families, Older adults')
    fireEvent.change(screen.getByLabelText('Organization name'), { target: { value: 'Harbour Helpers' } })
    fireEvent.change(screen.getByLabelText('Causes'), { target: { value: 'Environment' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(screen.getByText('Harbour Helpers')).toBeInTheDocument()
    expect(screen.getByText('Environment')).toBeInTheDocument()
    expect(screen.queryByText('Food security')).not.toBeInTheDocument()
  })

  it('opens Edit profile after a volunteer creates an account', async () => {
    renderAt('/volunteer/sign-up')
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    fireEvent.change(await screen.findByLabelText('Full name'), { target: { value: 'Sam Lee' } })
    fireEvent.change(screen.getByTestId('sign-up-email'), { target: { value: 'sam.lee@email.com' } })
    fireEvent.change(screen.getByTestId('sign-up-password'), { target: { value: 'goodtogether' } })
    fireEvent.change(screen.getByTestId('sign-up-confirm-password'), { target: { value: 'goodtogether' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('heading', { name: 'Edit profile' })).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toHaveValue('Sam Lee')
    expect(screen.getByTestId('location')).toHaveTextContent('/volunteer/profile/edit')
  })

  it('opens Edit organization after a coordinator creates an account', async () => {
    renderAt('/coordinator/sign-up')
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    fireEvent.change(await screen.findByLabelText('Organization name'), { target: { value: 'Harbour Helpers' } })
    fireEvent.change(screen.getByLabelText('Contact person'), { target: { value: 'Sam Lee' } })
    fireEvent.change(screen.getByTestId('sign-up-email'), { target: { value: 'sam@harbour.hk' } })
    fireEvent.change(screen.getByTestId('sign-up-password'), { target: { value: 'goodtogether' } })
    fireEvent.change(screen.getByTestId('sign-up-confirm-password'), { target: { value: 'goodtogether' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('heading', { name: 'Edit organization' })).toBeInTheDocument()
    expect(screen.getByLabelText('Organization name')).toHaveValue('Harbour Helpers')
    expect(screen.getByTestId('location')).toHaveTextContent('/organisation/edit')
  })

  it('keeps a coordinator off the volunteer edit page', async () => {
    renderAt('/volunteer/profile/edit', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Edit profile' })).not.toBeInTheDocument()
  })

  it('keeps a volunteer off the organization edit page', async () => {
    renderAt('/organisation/edit', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Edit organization' })).not.toBeInTheDocument()
  })
})
