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

describe('timetable screens', () => {
  it('shows a volunteer their assigned shifts and May calendar', async () => {
    renderAt('/volunteer/timetable', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument()
    expect(screen.getByText('See the shifts assigned to you.')).toBeInTheDocument()
    expect(screen.getByText('Community garden morning')).toBeInTheDocument()
    expect(screen.getByText('Saturday reading club')).toBeInTheDocument()
    expect(screen.getByText('Food bank evening shift')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Assigned shifts' }).parentElement).toHaveTextContent('3')
    expect(screen.queryByText('3 assigned')).not.toBeInTheDocument()
    expect(screen.queryByText('ENVIRONMENT')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'May 2025' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Timetable' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('main')).toHaveClass('overflow-y-auto', 'overscroll-none')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '1' })
  })

  it('opens the volunteer timetable from My profile', async () => {
    renderAt('/volunteer/profile', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.queryByText('Vmatch')).not.toBeInTheDocument()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '2' })
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('link', { name: 'Timetable' }))
    expect(await screen.findByText('See the shifts assigned to you.')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/volunteer/timetable')
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
    scrollTo.mockRestore()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '1' })
    fireEvent.click(screen.getByRole('link', { name: 'Profile' }))
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '2' })
  })

  it('sends a coordinator away from the volunteer timetable', async () => {
    renderAt('/volunteer/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(screen.queryByText('See the shifts assigned to you.')).not.toBeInTheDocument()
  })

  it('shows a coordinator the week and assigned volunteers', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument()
    expect(screen.getByText('See who is assigned, and the hours still open.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '12–18 May 2025' })).toBeInTheDocument()
    expect(screen.getByText('Maya Patel · General volunteer')).toBeInTheDocument()
    expect(screen.getByText('Theo Clarke · Garden lead')).toBeInTheDocument()
    expect(screen.getByText('Aisha Khan · General volunteer')).toBeInTheDocument()
    expect(screen.getByText('8 of 12 people')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Timetable' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Organization' })).not.toHaveAttribute('aria-current')
  })

  it('opens the coordinator timetable from Organization', async () => {
    renderAt('/organisation', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '2' })
    fireEvent.click(screen.getByRole('link', { name: 'Timetable' }))
    expect(await screen.findByText('Park clean-up afternoon')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/organisation/timetable')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '1' })
    fireEvent.click(screen.getByRole('link', { name: 'Organization' }))
    expect(await screen.findByText('Neighbourhood Collective')).toBeInTheDocument()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '2' })
  })

  it('sends a volunteer away from the coordinator timetable', async () => {
    renderAt('/organisation/timetable', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.queryByText('8 of 12 people')).not.toBeInTheDocument()
  })

  it('sends a signed-out person to volunteer sign-in', async () => {
    renderAt('/volunteer/timetable')
    expect(
      await screen.findByRole('heading', { name: /Sign in to find your next way to give back/i }),
    ).toBeInTheDocument()
  })
})
