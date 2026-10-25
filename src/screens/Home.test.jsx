import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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

describe('home screen', () => {
  it('shows a guest the discovery home', async () => {
    renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Small actions, brighter shores' })).toBeInTheDocument()
    expect(screen.queryByText('Popular this week')).not.toBeInTheDocument()
    expect(screen.getByText('A few hours here can mean the world.')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Gardening in Sai Kung')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Brighton Beach Clean-Up' })).toBeInTheDocument()
    expect(screen.getByText('One community for volunteers & coordinators.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
    expect(screen.queryByText('Read how neighbours use Vmatch.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/volunteer/sign-up')

    const community = screen.getByRole('region', { name: 'From the community' })
    expect(within(community).getByText('Elena Ho')).toBeInTheDocument()
    expect(within(community).getByText('Alex Wong')).toBeInTheDocument()
    expect(within(community).getByText('Maya Chan')).toBeInTheDocument()
    expect(within(community).getAllByRole('presentation')).toHaveLength(3)
  })

  it('filters activities and opens sign-in', async () => {
    renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Plant trees for tomorrow' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Food security' }))
    expect(screen.queryByRole('heading', { name: 'Plant trees for tomorrow' })).not.toBeInTheDocument()
    expect(screen.getByText('No activities match that search.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(
      await screen.findByRole('heading', { name: /Sign in to find your next way to give back/i }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/sign-in')
    fireEvent.click(screen.getByRole('link', { name: 'Browse home' }))
    expect(await screen.findByRole('heading', { name: 'Small actions, brighter shores' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/')
  })

  it('sends a signed-in volunteer to their home', async () => {
    renderAt('/', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Small actions, brighter shores' })).not.toBeInTheDocument()
  })
})
