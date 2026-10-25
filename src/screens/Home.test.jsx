import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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

function visibleStory(container, name) {
  return within(container)
    .getAllByText(name)
    .find((node) => !node.closest('[aria-hidden="true"]'))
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
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Community garden morning',
      'Plant trees for tomorrow',
      'Brighton Beach Clean-Up',
      'From the community',
    ])
    expect(screen.getByText('One community for volunteers & coordinators.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
    expect(screen.queryByText('Read how neighbours use Vmatch.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/volunteer/sign-up')

    const community = screen.getByRole('region', { name: 'From the community' })
    expect(visibleStory(community, 'Elena Ho')).toBeTruthy()
    expect(visibleStory(community, 'Alex Wong')).toBeUndefined()
    expect(visibleStory(community, 'Maya Chan')).toBeUndefined()
    expect(within(community).getAllByRole('presentation')).toHaveLength(1)
    expect(within(community).getAllByRole('presentation', { hidden: true })).toHaveLength(3)

    const stories = within(community).getByRole('group', { name: 'Community stories' })
    fireEvent.pointerDown(stories, { clientX: 200, pointerId: 1, pointerType: 'touch' })
    fireEvent.pointerUp(stories, { clientX: 120, pointerId: 1, pointerType: 'touch' })
    expect(visibleStory(community, 'Alex Wong')).toBeTruthy()
    expect(visibleStory(community, 'Elena Ho')).toBeUndefined()
  })

  it('keeps advancing community stories on a timer', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    try {
      renderAt('/')
      expect(await screen.findByRole('heading', { name: 'Small actions, brighter shores' })).toBeInTheDocument()
      const community = screen.getByRole('region', { name: 'From the community' })
      const stories = within(community).getByRole('group', { name: 'Community stories' })
      act(() => {
        vi.advanceTimersByTime(7000)
      })
      expect(visibleStory(community, 'Alex Wong')).toBeTruthy()
      fireEvent.mouseEnter(stories)
      act(() => {
        vi.advanceTimersByTime(7000)
      })
      expect(visibleStory(community, 'Maya Chan')).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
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
