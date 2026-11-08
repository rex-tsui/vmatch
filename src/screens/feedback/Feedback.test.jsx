import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppRoutes } from '../../App.jsx'
import { AuthProvider } from '../../auth/AuthContext.jsx'
import { createLocalAccounts } from '../../lib/accounts.js'
import { initialForm, validationMessages } from '../../lib/feedbackFields.js'

function storageFor(id = 'volunteer-maya') {
  const data = new Map([['vmatch.session', id]])
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) }
}

function open(path, storage) {
  render(<MemoryRouter initialEntries={[path]}><AuthProvider accounts={createLocalAccounts(storage)}><AppRoutes /></AuthProvider></MemoryRouter>)
}

const completedAnswers = {
  ...initialForm, overall_satisfaction: 5, instruction_clarity: 'Clear', workload: 'Too heavy',
  fatigue_level: 'Very tired', support_level: 'Sufficient', skills_utilisation: 'To a great extent',
  volunteer_again: 'Yes', future_preferences: ['More rest breaks'], coordinator_follow_up: 'Yes',
  positive_feedback: 'Friendly team', improvement_feedback: 'More breaks please',
}

afterEach(cleanup)

describe('feedback pages', () => {
  it('offers only applied activities without existing feedback and removes the two page links', async () => {
    const accounts = createLocalAccounts(storageFor())
    accounts.feedback.eligibleActivities = async () => [
      { id: 'pantry-packing', title: 'Already reviewed activity' },
      { id: 'greener-neighbourhood', title: 'Activity awaiting feedback' },
    ]
    accounts.feedback.list = async () => [{ ...completedAnswers, activity_id: 'pantry-packing', submission_reference: 'saved-feedback' }]
    render(<MemoryRouter initialEntries={['/volunteer/feedback']}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
    const selector = await screen.findByLabelText('Activity')
    expect(screen.queryByRole('option', { name: 'Already reviewed activity' })).not.toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Activity awaiting feedback' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Submit feedback' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'My feedback' })).not.toBeInTheDocument()
    fireEvent.change(selector, { target: { value: 'greener-neighbourhood' } })
    expect(screen.getByRole('button', { name: 'Submit Feedback' })).toBeInTheDocument()
    expect(screen.getByText('Activity awaiting feedback')).toBeInTheDocument()
  })

  it('marks every unanswered required question and focuses the first omission without losing answers', async () => {
    const storage = storageFor()
    open('/volunteer/feedback', storage)
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    for (const message of Object.values(validationMessages)) {
      expect(screen.getByText(message)).toHaveAttribute('role', 'alert')
    }
    expect(document.querySelectorAll('.question-block[aria-invalid="true"]')).toHaveLength(9)
    expect(screen.getByRole('group', { name: /How satisfied were you with the activity overall/ })).toHaveFocus()
    expect(storage.getItem('vmatch.volunteer-feedback')).toBeNull()
    for (const [name, answer] of [
      ['Overall satisfaction rating', '5 out of 5 stars'], ['Instruction clarity', 'Clear'],
      ['Workload', 'About right'], ['Support level', 'Sufficient'],
      ['Skills utilisation', 'To a great extent'], ['Volunteer again', 'Yes'], ['Coordinator follow-up', 'No'],
    ]) fireEvent.click(within(screen.getByRole('radiogroup', { name })).getByRole('radio', { name: answer }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'More rest breaks' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    expect(document.querySelectorAll('.question-block[aria-invalid="true"]')).toHaveLength(1)
    expect(screen.getByRole('group', { name: /How tired did you feel after the activity/ })).toHaveFocus()
    expect(screen.getByText(validationMessages.fatigue_level)).toHaveAttribute('role', 'alert')
    expect(screen.getByRole('radio', { name: '5 out of 5 stars' })).toHaveAttribute('aria-checked', 'true')
    expect(storage.getItem('vmatch.volunteer-feedback')).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: 'Not tired' }))
    expect(screen.queryByText(validationMessages.fatigue_level)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    expect(await screen.findByRole('heading', { name: 'Feedback submitted successfully!' })).toBeInTheDocument()
  })

  it('validates, saves, reloads and edits a submission, and shows it to the coordinator', async () => {
    const storage = storageFor()
    open('/volunteer/feedback', storage)
    expect(await screen.findByLabelText('Activity')).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    expect(screen.getByText('Please select an overall rating.')).toBeInTheDocument()
    for (const [name, answer] of [
      ['Overall satisfaction rating', '5 out of 5 stars'], ['Instruction clarity', 'Clear'],
      ['Workload', 'Too heavy'], ['Fatigue level', 'Very tired'], ['Support level', 'Sufficient'],
      ['Skills utilisation', 'To a great extent'], ['Volunteer again', 'Yes'], ['Coordinator follow-up', 'Yes'],
    ]) fireEvent.click(within(screen.getByRole('radiogroup', { name })).getByRole('radio', { name: answer }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'More rest breaks' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'What could we improve?' }), { target: { value: 'More breaks please' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    expect(await screen.findByRole('heading', { name: 'Feedback submitted successfully!' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Saved answers' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'View feedback' }))
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(await screen.findByText('More breaks please')).toBeInTheDocument()

    cleanup()
    open('/volunteer/feedback/review', storage)
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(screen.queryByRole('button', { name: 'View Answers' })).not.toBeInTheDocument()
    expect(screen.getByText('More breaks please')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Feedback' }))
    const comment = await screen.findByRole('textbox', { name: 'What could we improve?' })
    expect(comment).toHaveValue('More breaks please')
    fireEvent.change(comment, { target: { value: 'A longer briefing' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(await screen.findByRole('heading', { name: 'Feedback updated successfully!' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'View feedback' }))
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(await screen.findByText('A longer briefing')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Submitted feedback (1)' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit', exact: true })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Feedback' })).toBeInTheDocument()

    cleanup()
    storage.setItem('vmatch.session', 'coordinator-neighbourhood')
    open('/organisation/feedback', storage)
    expect(await screen.findByRole('heading', { name: 'Feedback overview' })).toBeInTheDocument()
    const activitySelector = await screen.findByLabelText('Activity')
    expect(activitySelector).toHaveValue('')
    expect(screen.queryByText('Average satisfaction')).not.toBeInTheDocument()
    fireEvent.change(activitySelector, { target: { value: 'pantry-packing' } })
    expect(await screen.findByText('5.0 / 5')).toBeInTheDocument()
    expect(screen.getByText('Prioritise review')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { expanded: false }))
    expect(screen.getByText('A longer briefing')).toBeInTheDocument()
  })

  it('shows coordinator feedback only after selecting an activity and clears details when switching', async () => {
    const accounts = createLocalAccounts(storageFor('coordinator-neighbourhood'))
    accounts.feedback.list = async () => [
      { ...completedAnswers, activity_id: 'pantry-packing', activity_title: 'Community pantry packing', submission_reference: 'pantry-feedback', submitted_at: '2026-11-01T10:00:00Z', improvement_feedback: 'Pantry comment' },
      { ...completedAnswers, activity_id: 'greener-neighbourhood', activity_title: 'Grow a greener neighbourhood', submission_reference: 'garden-feedback', submitted_at: '2026-11-01T10:00:00Z', overall_satisfaction: 2, improvement_feedback: 'Garden comment' },
    ]
    render(<MemoryRouter initialEntries={['/organisation/feedback']}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
    const selector = await screen.findByLabelText('Activity')
    expect(selector).toHaveValue('')
    expect(screen.queryByText('Total submissions')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Individual feedback' })).not.toBeInTheDocument()
    fireEvent.change(selector, { target: { value: 'pantry-packing' } })
    expect(screen.getByText('5.0 / 5')).toBeInTheDocument()
    expect(screen.queryByText('pantry-feedback')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Feedback 1/ }))
    expect(screen.getByText('Pantry comment')).toBeInTheDocument()
    expect(screen.queryByText('Garden comment')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to activity selection' }))
    expect(screen.queryByText('Total submissions')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Activity'), { target: { value: 'greener-neighbourhood' } })
    expect(screen.getByText('2.0 / 5')).toBeInTheDocument()
    expect(screen.queryByText('Pantry comment')).not.toBeInTheDocument()
    expect(screen.queryByText('garden-feedback')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Feedback 1/ })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: /Feedback 1/ }))
    expect(screen.getByText('Garden comment')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to activity selection' }))
    expect(screen.queryByText('Total submissions')).not.toBeInTheDocument()
    expect(screen.queryByText('Garden comment')).not.toBeInTheDocument()
    expect(screen.getByText('Choose an activity to view its feedback.')).toBeInTheDocument()
  })

  it.each(['activity', 'activity_id'])('requires activity selection before showing questions even with %s in the URL', async (parameter) => {
    open(`/volunteer/feedback?${parameter}=pantry-packing`, storageFor())
    const selector = await screen.findByLabelText('Activity')
    expect(selector).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    fireEvent.change(selector, { target: { value: 'pantry-packing' } })
    expect(screen.getByRole('button', { name: 'Submit Feedback' })).toBeInTheDocument()
    expect(screen.getByText('Community pantry packing')).toBeInTheDocument()
    expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Change activity' }))
    expect(screen.getByLabelText('Activity')).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'My feedback' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Submit feedback' })).not.toBeInTheDocument()
  })

  it('clears unsaved answers when changing an activity from the generic form', async () => {
    open('/volunteer/feedback', storageFor())
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'What could we improve?' }), { target: { value: 'Old activity notes' } })
    expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Change activity' }))
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Choose an activity' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(screen.getByRole('textbox', { name: 'What could we improve?' })).toHaveValue('')
  })

  it.each(['activity', 'activity_id'])('hides submitted activities with %s and allows editing from review', async (parameter) => {
    const storage = storageFor()
    const accounts = createLocalAccounts(storage)
    await accounts.feedback.save(await accounts.getSession(), 'pantry-packing', completedAnswers)
    open(`/volunteer/feedback?${parameter}=pantry-packing`, storage)
    expect(await screen.findByText(/No activities awaiting feedback/)).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Community pantry packing' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    cleanup()
    open('/volunteer/feedback/review', storage)
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(await screen.findByRole('heading', { name: 'Saved answers' })).toBeInTheDocument()
    expect(screen.getByText('More breaks please')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Feedback' }))
    const comment = await screen.findByRole('textbox', { name: 'What could we improve?' })
    expect(comment).toHaveValue('More breaks please')
    expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
    fireEvent.change(comment, { target: { value: 'Updated activity feedback' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    fireEvent.click(await screen.findByRole('button', { name: 'View feedback' }))
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(await screen.findByText('Updated activity feedback')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Submit feedback' })).not.toBeInTheDocument()
    expect(JSON.parse(storage.getItem('vmatch.volunteer-feedback'))).toHaveLength(1)
  })

  it.each(['greener-neighbourhood', 'missing-activity'])('rejects an ineligible activity URL: %s', async (activityId) => {
    open(`/volunteer/feedback?activity=${activityId}`, storageFor())
    expect(await screen.findByText('You can only give feedback for an activity you have applied to.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
  })

  it.each(['activity', 'activity_id'])('requires selection in review with %s and isolates answers when switching activities', async (parameter) => {
    const accounts = createLocalAccounts(storageFor())
    accounts.feedback.list = async () => [
      { ...completedAnswers, activity_id: 'pantry-packing', activity_title: 'Pantry activity', submission_reference: 'pantry-feedback' },
      { ...completedAnswers, activity_id: 'greener-neighbourhood', activity_title: 'Garden activity', submission_reference: 'garden-feedback', improvement_feedback: 'Other activity comment' },
    ]
    render(<MemoryRouter initialEntries={[`/volunteer/feedback/review?${parameter}=pantry-packing`]}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
    expect(await screen.findByLabelText('Activity')).toHaveValue('')
    expect(screen.queryByRole('heading', { name: 'Saved answers' })).not.toBeInTheDocument()
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(await screen.findByRole('heading', { name: 'Saved answers' })).toBeInTheDocument()
    expect(screen.getByText('Pantry activity')).toBeInTheDocument()
    expect(screen.queryByText('Garden activity')).not.toBeInTheDocument()
    expect(screen.queryByText('Other activity comment')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to activity selection' }))
    expect(screen.queryByText('More breaks please')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Activity'), { target: { value: 'greener-neighbourhood' } })
    expect(screen.getByText('Other activity comment')).toBeInTheDocument()
    expect(screen.queryByText('More breaks please')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Feedback' }))
    expect(await screen.findByRole('textbox', { name: 'What could we improve?' })).toHaveValue('Other activity comment')
  })

  it.each(['activity', 'activity_id'])('requires coordinator selection with %s and includes activities without feedback', async (parameter) => {
    open(`/organisation/feedback?${parameter}=pantry-packing`, storageFor('coordinator-neighbourhood'))
    expect(screen.queryByText('Total submissions')).not.toBeInTheDocument()
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(screen.queryByText('Total submissions')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Workload' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Fatigue level' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Volunteer again' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Community pantry packing' })).toBeInTheDocument()
    expect(screen.getByText('No feedback has been submitted for this activity yet.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back to activity selection' })).toBeInTheDocument()
  })

  it('opens only the requested coordinator activity statistics', async () => {
    const accounts = createLocalAccounts(storageFor('coordinator-neighbourhood'))
    accounts.feedback.list = async () => [
      { ...completedAnswers, activity_id: 'pantry-packing', submission_reference: 'pantry-feedback' },
      { ...completedAnswers, activity_id: 'greener-neighbourhood', submission_reference: 'garden-feedback', overall_satisfaction: 1 },
    ]
    render(<MemoryRouter initialEntries={['/organisation/feedback?activity=pantry-packing']}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(await screen.findByText('5.0 / 5')).toBeInTheDocument()
    expect(screen.queryByText('1.0 / 5')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
  })

  it('excludes activities belonging to another organization from the coordinator picker', async () => {
    const accounts = createLocalAccounts(storageFor('coordinator-neighbourhood'))
    accounts.activities.listCoordinatorPublished = async () => [
      { id: 'other-activity', title: 'Private activity', organisation: 'Another organization' },
      { id: 'own-activity', title: 'Our activity', organisation: 'Neighbourhood Collective' },
    ]
    render(<MemoryRouter initialEntries={['/organisation/feedback?activity=other-activity']}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
    expect(await screen.findByLabelText('Activity')).toHaveValue('')
    expect(screen.queryByRole('option', { name: 'Private activity' })).not.toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Our activity' })).toBeInTheDocument()
    expect(screen.queryByText('Private activity')).not.toBeInTheDocument()
    expect(screen.queryByText('Total submissions')).not.toBeInTheDocument()
  })

  it('selects an activity, fills feedback and shows success from the Leave feedback URL', async () => {
    const storage = storageFor()
    open('/volunteer/feedback?activity_id=pantry-packing', storage)
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
    for (const [name, answer] of [
      ['Overall satisfaction rating', '5 out of 5 stars'], ['Instruction clarity', 'Clear'],
      ['Workload', 'About right'], ['Fatigue level', 'Not tired'], ['Support level', 'Sufficient'],
      ['Skills utilisation', 'To a great extent'], ['Volunteer again', 'Yes'], ['Coordinator follow-up', 'No'],
    ]) fireEvent.click(within(screen.getByRole('radiogroup', { name })).getByRole('radio', { name: answer }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'More rest breaks' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit Feedback' }))
    expect(await screen.findByRole('heading', { name: 'Feedback submitted successfully!' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit Feedback' })).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'View feedback' }))
    fireEvent.change(await screen.findByLabelText('Activity'), { target: { value: 'pantry-packing' } })
    expect(await screen.findByRole('heading', { name: 'Saved answers' })).toBeInTheDocument()
    const [record] = JSON.parse(storage.getItem('vmatch.volunteer-feedback'))
    expect(record.activity_id).toBe('pantry-packing')

    cleanup()
    // This is the exact query shape used by main's Edit feedback button.
    open(`/volunteer/feedback?activity_id=pantry-packing&edit=${encodeURIComponent(record.submission_reference)}`, storage)
    expect(await screen.findByRole('button', { name: 'Save Changes' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '5 out of 5 stars' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.queryByLabelText('Activity')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to my feedback' }))
    expect(await screen.findByLabelText('Activity')).toHaveValue('')
    expect(screen.getByRole('heading', { name: 'View saved feedback' })).toBeInTheDocument()
  })

  it('rejects an Edit feedback URL whose activity does not match the saved record', async () => {
    const storage = storageFor()
    const accounts = createLocalAccounts(storage)
    const record = await accounts.feedback.save(await accounts.getSession(), 'pantry-packing', completedAnswers)
    open(`/volunteer/feedback?activity_id=greener-neighbourhood&edit=${encodeURIComponent(record.submission_reference)}`, storage)
    expect(await screen.findByRole('alert')).toHaveTextContent('Saved feedback not found for this activity.')
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument()
  })

  it('keeps another volunteer’s feedback private', async () => {
    const storage = storageFor()
    const accounts = createLocalAccounts(storage)
    await accounts.feedback.save(await accounts.getSession(), 'pantry-packing', completedAnswers)
    storage.setItem('vmatch.session', 'applicant-daniel')
    expect(await accounts.feedback.list({ id: 'applicant-daniel', role: 'volunteer' })).toEqual([])
  })

  it.each([
    ['/volunteer/feedback', 'coordinator-neighbourhood', 'Organization'],
    ['/volunteer/feedback/review', 'coordinator-neighbourhood', 'Organization'],
    ['/organisation/feedback', 'volunteer-maya', 'My profile'],
  ])('redirects the wrong role from %s', async (path, id, heading) => {
    open(path, storageFor(id))
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Feedback pages' })).not.toBeInTheDocument()
  })

  it('shows a loading failure and can retry', async () => {
    const accounts = createLocalAccounts(storageFor())
    let fail = true
    accounts.feedback.list = async () => { if (fail) throw new Error('Connection lost'); return [] }
    render(<MemoryRouter initialEntries={['/volunteer/feedback/review']}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
    expect(await screen.findByText('Connection lost')).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('No saved feedback yet.')).toBeInTheDocument()
  })

  it('keeps answers and shows an error instead of a success screen when saving fails', async () => {
    const accounts = createLocalAccounts(storageFor())
    accounts.feedback.list = async () => [{ ...completedAnswers, activity_id: 'pantry-packing', activity_title: 'Community pantry packing', submission_reference: 'saved-feedback' }]
    accounts.feedback.save = async () => { throw new Error('Could not save feedback') }
    render(<MemoryRouter initialEntries={['/volunteer/feedback?edit=saved-feedback']}><AuthProvider accounts={accounts}><AppRoutes /></AuthProvider></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: 'Save Changes' }))
    expect(await screen.findByText('Could not save feedback')).toHaveAttribute('role', 'alert')
    expect(screen.queryByText('Feedback updated successfully!')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'View feedback' })).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'What could we improve?' })).toHaveValue('More breaks please')
  })
})
