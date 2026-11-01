import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { AuthProvider } from '../auth/AuthContext.jsx'

const formPath = '/volunteer/activities/pantry-packing/feedback'

function renderFeedback(path, role = 'volunteer') {
  const accounts = {
    getSession: async () => ({ id: `${role}-test`, role, fullName: 'Test User' }),
    activities: { getPublishedById: async () => ({ id: 'pantry-packing', title: 'Community pantry packing' }) },
  }
  render(<MemoryRouter initialEntries={[path]}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
}

afterEach(() => { cleanup(); vi.unstubAllEnvs() })

function answerSelections() {
  const choose = (group, answer) => fireEvent.click(within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name: answer }))
  choose('Overall satisfaction rating', '5 out of 5 stars')
  choose('Instruction clarity', 'Clear')
  choose('Workload', 'About right')
  choose('Fatigue level', 'Not tired')
  choose('Support level', 'Sufficient')
  choose('Skills utilisation', 'To a great extent')
  choose('Volunteer again', 'Yes')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Additional training' }))
  choose('Coordinator follow-up', 'No')
}

describe('feedback integration', () => {
  it('retains the existing volunteer bottom navigation and validates required answers', async () => {
    renderFeedback(formPath)
    await screen.findByRole('heading', { name: 'Volunteer feedback' })
    const nav = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(nav).getAllByRole('link')).toHaveLength(3)
    expect(within(nav).getByRole('link', { name: 'Activities' })).toHaveAttribute('href', '/volunteer/activities')
    expect(within(nav).getByRole('link', { name: 'Timetable' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Profile' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Review Feedback' }))
    expect(screen.getByText('Please answer all highlighted selection questions.')).toBeInTheDocument()
  })

  it('keeps answers through review and edit, and completes without saving', async () => {
    const save = vi.spyOn(Storage.prototype, 'setItem')
    renderFeedback(formPath)
    await screen.findByRole('heading', { name: 'Volunteer feedback' })
    answerSelections()
    fireEvent.change(screen.getByRole('textbox', { name: 'What did you like most about the activity?' }), { target: { value: 'Welcoming team' } })
    fireEvent.click(screen.getByRole('button', { name: 'Review Feedback' }))
    expect(await screen.findByRole('heading', { name: 'Review feedback' })).toBeInTheDocument()
    expect(screen.getByText('Welcoming team')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Edit Feedback' }))
    expect(screen.getByRole('textbox', { name: 'What did you like most about the activity?' })).toHaveValue('Welcoming team')
    fireEvent.click(screen.getByRole('button', { name: 'Review Feedback' }))
    fireEvent.click(screen.getByRole('button', { name: 'Complete feedback preview' }))
    expect(screen.getByRole('heading', { name: 'Feedback preview complete' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Preview complete' })).toBeDisabled()
    expect(save).not.toHaveBeenCalled()
    save.mockRestore()
  })

  it('returns a direct review URL without a draft to the form', async () => {
    renderFeedback(`${formPath}/review`)
    expect(await screen.findByRole('heading', { name: 'Volunteer feedback' })).toBeInTheDocument()
  })

  it('shows the coordinator overview with the existing coordinator navigation', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    renderFeedback('/organisation/feedback', 'coordinator')
    expect(await screen.findByRole('heading', { name: 'Feedback overview' })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('link', { name: 'Organization' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Community pantry packing (2)' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /SAMPLE-002/ }))
    expect(screen.getByText('A short briefing at the start would help.')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'greener-neighbourhood' } })
    expect(screen.queryByText('SAMPLE-002')).not.toBeInTheDocument()
    expect(screen.getByText('SAMPLE-003')).toBeInTheDocument()
  })

  it('shows no sample feedback when Supabase is configured', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'example')
    renderFeedback('/organisation/feedback', 'coordinator')
    expect(await screen.findByText('No feedback to display.')).toBeInTheDocument()
    expect(screen.queryByText('SAMPLE-001')).not.toBeInTheDocument()
  })

  it.each([
    ['/organisation/feedback', 'volunteer'],
    [formPath, 'coordinator'],
  ])('prevents the wrong role opening %s', async (path, role) => {
    renderFeedback(path, role)
    await screen.findByRole('navigation', { name: 'Primary' })
    expect(screen.queryByRole('heading', { name: 'Feedback overview' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Volunteer feedback' })).not.toBeInTheDocument()
  })
})
