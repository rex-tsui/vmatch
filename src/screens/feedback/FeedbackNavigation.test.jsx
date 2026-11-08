import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../../App.jsx'
import { AuthProvider } from '../../auth/AuthContext.jsx'
import { createLocalAccounts } from '../../lib/accounts.js'
import { initialForm } from '../../lib/feedbackFields.js'

const answers = {
  ...initialForm, overall_satisfaction: 4, instruction_clarity: 'Clear', workload: 'About right',
  fatigue_level: 'Not tired', support_level: 'Sufficient', skills_utilisation: 'To some extent',
  volunteer_again: 'Yes', future_preferences: ['Additional training'], coordinator_follow_up: 'No',
}
const activities = [
  { id: 'pantry-packing', title: 'Pantry activity', organisation: 'Neighbourhood Collective' },
  { id: 'greener-neighbourhood', title: 'Garden activity', organisation: 'Neighbourhood Collective' },
]
const records = activities.map((activity, index) => ({
  ...answers, activity_id: activity.id, activity_title: activity.title, profile_id: 'volunteer-maya',
  submission_reference: `feedback-${index}`, submitted_at: '2026-11-01T10:00:00Z',
  improvement_feedback: index ? 'Garden answers' : 'Pantry answers',
}))

function Location() {
  const location = useLocation()
  return <output data-testid="feedback-location">{location.pathname}{location.search}</output>
}

function setup(role, path, saved = records) {
  const data = new Map([
    ['vmatch.session', role === 'coordinator' ? 'coordinator-neighbourhood' : 'volunteer-maya'],
    ['vmatch.volunteer-feedback', JSON.stringify(saved)],
  ])
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) }
  const accounts = createLocalAccounts(storage)
  accounts.feedback.eligibleActivities = async () => activities
  accounts.activities.listCoordinatorPublished = async () => activities
  render(<MemoryRouter initialEntries={[path]}><AuthProvider accounts={accounts}><AppRoutes /><Location /></AuthProvider></MemoryRouter>)
  return { accounts, storage }
}

afterEach(cleanup)

describe('feedback entry and selection destinations', () => {
  it.each([
    ['volunteer', '/volunteer/profile', 'Feedback', '/volunteer/feedback', 'Tell us about your experience'],
    ['volunteer', '/volunteer/profile', 'View / Edit feedback', '/volunteer/feedback/review', 'View saved feedback'],
    ['coordinator', '/organisation/activities', 'View feedback', '/organisation/feedback', 'Feedback overview'],
  ])('%s enters %s using %s and stays in the correct page when choosing activities', async (role, home, button, destination, heading) => {
    setup(role, home, button === 'Feedback' ? [] : records)
    fireEvent.click(await screen.findByRole('button', { name: button, exact: true }))
    let selector = await screen.findByLabelText('Activity')
    expect(screen.getByTestId('feedback-location')).toHaveTextContent(destination)
    // Empty or unknown values must leave the picker in place.
    fireEvent.change(selector, { target: { value: '' } })
    fireEvent.change(selector, { target: { value: 'not-an-available-activity' } })
    expect(screen.getByLabelText('Activity')).toHaveValue('')
    expect(screen.getByTestId('feedback-location').textContent).toBe(destination)
    for (const activity of activities) {
      const main = selector.closest('main')
      main.scrollTop = 450
      fireEvent.change(selector, { target: { value: activity.id } })
      expect(main.scrollTop).toBe(0)
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
      expect(screen.getByTestId('feedback-location').textContent).toBe(destination)
      expect(screen.getByText(activity.title)).toBeInTheDocument()
      expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
      if (button === 'View / Edit feedback') {
        expect(screen.getByText(activity.id === 'pantry-packing' ? 'Pantry answers' : 'Garden answers')).toBeInTheDocument()
        expect(screen.queryByText(activity.id === 'pantry-packing' ? 'Garden answers' : 'Pantry answers')).not.toBeInTheDocument()
      }
      main.scrollTop = 900
      fireEvent.click(screen.getByRole('button', { name: button === 'Feedback' ? 'Change activity' : 'Back to activity selection' }))
      expect(main.scrollTop).toBe(0)
      selector = screen.getByLabelText('Activity')
      expect(selector).toHaveValue('')
      expect(screen.getByTestId('feedback-location').textContent).toBe(destination)
    }
  })

  it('does not redirect when returning to input after submitting one activity and choosing another', async () => {
    const { storage } = setup('volunteer', '/volunteer/feedback', [])
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    for (const [name, answer] of [
      ['Overall satisfaction rating', '4 out of 5 stars'], ['Instruction clarity', 'Clear'],
      ['Workload', 'About right'], ['Fatigue level', 'Not tired'], ['Support level', 'Sufficient'],
      ['Skills utilisation', 'To some extent'], ['Volunteer again', 'Yes'], ['Coordinator follow-up', 'No'],
    ]) fireEvent.click(within(screen.getByRole('radiogroup', { name })).getByRole('radio', { name: answer }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Additional training' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    expect(await screen.findByRole('heading', { name: 'Feedback submitted successfully!' })).toBeInTheDocument()
    expect(JSON.parse(storage.getItem('vmatch.volunteer-feedback'))).toHaveLength(1)
    fireEvent.click(screen.getByRole('link', { name: 'Profile', exact: true }))
    fireEvent.click(await screen.findByRole('button', { name: 'Feedback', exact: true }))
    const selector = await screen.findByLabelText('Activity')
    expect(screen.queryByRole('option', { name: 'Pantry activity' })).not.toBeInTheDocument()
    fireEvent.change(selector, { target: { value: 'pantry-packing' } })
    expect(screen.getByLabelText('Activity')).toBeInTheDocument()
    expect(screen.getByTestId('feedback-location').textContent).toBe('/volunteer/feedback')
    fireEvent.change(selector, { target: { value: 'greener-neighbourhood' } })
    expect(screen.getByRole('heading', { name: 'Tell us about your experience' })).toBeInTheDocument()
    expect(screen.getByText('Garden activity')).toBeInTheDocument()
    expect(screen.getByTestId('feedback-location').textContent).toBe('/volunteer/feedback')
    expect(screen.queryByRole('heading', { name: 'Saved answers' })).not.toBeInTheDocument()
  })

  it('edits and saves only the selected activity, then returns to the feedback picker', async () => {
    const { storage } = setup('volunteer', '/volunteer/feedback/review')
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'greener-neighbourhood' } })
    fireEvent.click(screen.getByRole('button', { name: 'Edit Feedback' }))
    expect(await screen.findByRole('textbox', { name: 'What could we improve?' })).toHaveValue('Garden answers')
    expect(screen.getByTestId('feedback-location').textContent).toBe('/volunteer/feedback?edit=feedback-1&activity=greener-neighbourhood')
    fireEvent.change(screen.getByRole('textbox', { name: 'What could we improve?' }), { target: { value: 'Updated garden answers' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(await screen.findByRole('heading', { name: 'Feedback updated successfully!' })).toBeInTheDocument()
    const saved = JSON.parse(storage.getItem('vmatch.volunteer-feedback'))
    expect(saved).toHaveLength(2)
    expect(saved.find((row) => row.activity_id === 'pantry-packing')).toEqual(records[0])
    expect(saved.find((row) => row.activity_id === 'greener-neighbourhood').improvement_feedback).toBe('Updated garden answers')
    fireEvent.click(screen.getByRole('button', { name: 'View feedback' }))
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'greener-neighbourhood' } })
    expect(screen.getByText('Updated garden answers')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Feedback' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Back to my feedback' }))
    expect(await screen.findByLabelText('Activity')).toHaveValue('')
    expect(screen.getByTestId('feedback-location').textContent).toBe('/volunteer/feedback/review')
  })

  it('submits the chosen activity ID and shows success without navigating to another activity', async () => {
    const { accounts } = setup('volunteer', '/volunteer/feedback', [])
    accounts.feedback.save = vi.fn(async (session, activityId, form) => ({ ...form, profile_id: session.id, activity_id: activityId, submission_reference: 'new-feedback' }))
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'greener-neighbourhood' } })
    for (const [name, answer] of [
      ['Overall satisfaction rating', '4 out of 5 stars'], ['Instruction clarity', 'Clear'],
      ['Workload', 'About right'], ['Fatigue level', 'Not tired'], ['Support level', 'Sufficient'],
      ['Skills utilisation', 'To some extent'], ['Volunteer again', 'Yes'], ['Coordinator follow-up', 'No'],
    ]) fireEvent.click(within(screen.getByRole('radiogroup', { name })).getByRole('radio', { name: answer }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Additional training' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    expect(await screen.findByRole('heading', { name: 'Feedback submitted successfully!' })).toBeInTheDocument()
    expect(accounts.feedback.save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'volunteer-maya' }), 'greener-neighbourhood', answers, null)
    expect(screen.getByTestId('feedback-location').textContent).toBe('/volunteer/feedback')
  })
})
