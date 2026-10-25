import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

describe('open activity screens', () => {
  it('shows a volunteer the open activities', async () => {
    renderAt('/volunteer/activities', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'Open activities' })).toBeInTheDocument()
    expect(screen.getByText('A few hours of your time can mean the world to someone nearby.')).toBeInTheDocument()
    expect(screen.queryByText('Good things happening in Hong Kong')).not.toBeInTheDocument()
    expect(screen.queryByText('FOOD SECURITY')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Open for applications' })).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('Community pantry packing')).toBeInTheDocument()
    expect(screen.getByText('Grow a greener neighbourhood')).toBeInTheDocument()
    expect(screen.getByText('Tea & stories with seniors')).toBeInTheDocument()
    expect(screen.getByText('A cleaner coast, together')).toBeInTheDocument()
    expect(screen.getByText('Little readers, big futures')).toBeInTheDocument()
    expect(screen.getAllByText('Neighbourhood Collective')).toHaveLength(5)
    expect(screen.queryByText('Vmatch')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add activity' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Activities' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '0' })
  })

  it('opens Open activities from My profile', async () => {
    renderAt('/volunteer/profile', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Account settings' })).toHaveAttribute(
      'href',
      '/volunteer/account-settings',
    )
    expect(screen.queryByText('Account settings')).not.toBeInTheDocument()
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('link', { name: 'Activities' }))
    expect(await screen.findByRole('heading', { name: 'Open activities' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/volunteer/activities')
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
    scrollTo.mockRestore()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '0' })
  })

  it('sends a coordinator away from Open activities', async () => {
    renderAt('/volunteer/activities', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(screen.queryByText('Open for applications')).not.toBeInTheDocument()
  })

  it('shows a coordinator their published activities', async () => {
    renderAt('/organisation/activities', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'My activities' })).toBeInTheDocument()
    expect(screen.getByText('Bring people together. Keep good growing.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add activity' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your activities' })).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.queryByText('4 published')).not.toBeInTheDocument()
    expect(screen.getByText('3 Applicants')).toBeInTheDocument()
    expect(screen.getByText('6 Applicants')).toBeInTheDocument()
    expect(screen.getByText('4 Applicants')).toBeInTheDocument()
    expect(screen.getByText('8 Applicants')).toBeInTheDocument()
    expect(screen.getAllByText('Review applications →')).toHaveLength(4)
    expect(screen.queryByText('Little readers, big futures')).not.toBeInTheDocument()
    expect(screen.queryByText('Vmatch')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Activities' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Organization' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '0' })
  })

  it('opens My activities from Organization', async () => {
    renderAt('/organisation', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Account settings' })).toHaveAttribute(
      'href',
      '/organisation/account-settings',
    )
    fireEvent.click(screen.getByRole('link', { name: 'Activities' }))
    expect(await screen.findByRole('heading', { name: 'My activities' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/organisation/activities')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '0' })
    fireEvent.click(screen.getByRole('link', { name: 'Organization' }))
    expect(await screen.findByText('Neighbourhood Collective')).toBeInTheDocument()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '2' })
  })

  it('sends a volunteer away from My activities', async () => {
    renderAt('/organisation/activities', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.queryByText('4 published')).not.toBeInTheDocument()
  })

  it('sends a signed-out person to volunteer sign-in', async () => {
    renderAt('/volunteer/activities')
    expect(
      await screen.findByRole('heading', { name: /Sign in to find your next way to give back/i }),
    ).toBeInTheDocument()
  })
})
