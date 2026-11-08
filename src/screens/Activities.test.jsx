import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { AuthProvider } from '../auth/AuthContext.jsx'
import { coverSrc } from '../lib/activityCovers.js'
import { createLocalAccounts } from '../lib/accounts.js'

function memoryStorage(sessionId, extraActivities = [], feedbackRecords = []) {
  const data = new Map()
  if (sessionId) {
    data.set('vmatch.session', sessionId)
  }
  if (extraActivities.length) {
    data.set('vmatch.coordinator.activities', JSON.stringify(extraActivities))
  }
  if (feedbackRecords.length) {
    data.set('vmatch.volunteer-feedback', JSON.stringify(feedbackRecords))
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

function renderAt(path, sessionId, extraActivities = [], feedbackRecords = []) {
  const accounts = createLocalAccounts(memoryStorage(sessionId, extraActivities, feedbackRecords))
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
    expect(await screen.findByText('Community pantry packing')).toBeInTheDocument()
    expect(screen.getByText('Sat, 24 Oct')).toBeInTheDocument()
    expect(screen.getByText('09:00–12:00')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByText('Grow a greener neighbourhood')).toBeInTheDocument()
    expect(screen.getByText('Tea & stories with seniors')).toBeInTheDocument()
    expect(screen.getByText('A cleaner coast, together')).toBeInTheDocument()
    expect(screen.queryByText('Little readers, big futures')).not.toBeInTheDocument()
    expect(screen.getAllByText('Neighbourhood Collective')).toHaveLength(4)
    expect(screen.queryByText('Vmatch')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add activity' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Activities' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '0' })
  })

  it('shows the activity status on the volunteer activity page', async () => {
    renderAt('/volunteer/activities/status-test', 'volunteer-maya', [
      {
        id: 'status-test',
        title: 'Status test activity',
        place: 'Neighbourhood Hub',
        startDate: '2026-10-24',
        endDate: '2026-10-24',
        startTime: '09:00',
        endTime: '12:00',
        capacity: 12,
        published: true,
        statusName: 'registration_closed',
        description: '',
      },
    ])

    expect(await screen.findByText('Registration closed')).toBeInTheDocument()
  })

  it('shows feedback for completed activities and links to the feedback form', async () => {
    const activity = {
      id: 'completed-test',
      title: 'Completed test activity',
      place: 'Neighbourhood Hub',
      startDate: '2026-10-24',
      endDate: '2026-10-24',
      startTime: '09:00',
      endTime: '12:00',
      capacity: 12,
      published: true,
      statusName: 'completed',
      description: '',
    }
    const record = {
      submission_reference: 'feedback-test',
      profile_id: 'volunteer-maya',
      activity_id: activity.id,
      overall_satisfaction: 5,
      positive_feedback: 'A great day',
    }

    renderAt(`/volunteer/activities/${activity.id}`, 'volunteer-maya', [activity], [record])

    expect(await screen.findByText('A great day')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit feedback' })).toHaveAttribute(
      'href',
      `/volunteer/feedback?activity_id=${activity.id}&edit=feedback-test`,
    )
  })

  it('shows No Feedback yet for a completed activity without feedback', async () => {
    const activity = {
      id: 'completed-empty',
      title: 'Completed activity',
      place: 'Neighbourhood Hub',
      startDate: '2026-10-24',
      endDate: '2026-10-24',
      startTime: '09:00',
      endTime: '12:00',
      capacity: 12,
      published: true,
      statusName: 'completed',
      description: '',
    }
    renderAt(`/volunteer/activities/${activity.id}`, 'volunteer-maya', [activity])

    expect(await screen.findByText('No Feedback yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Leave feedback' })).toHaveAttribute(
      'href',
      `/volunteer/feedback?activity_id=${activity.id}`,
    )
  })

  it('filters open activities by title and can clear the filters', async () => {
    renderAt('/volunteer/activities', 'volunteer-maya')
    expect(await screen.findByText('Community pantry packing')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(screen.getByRole('dialog', { name: 'Filter activities' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Keywords'), { target: { value: 'CLEANER' } })
    fireEvent.click(screen.getByRole('button', { name: 'Show activities' }))

    expect(screen.getByText('A cleaner coast, together')).toBeInTheDocument()
    expect(screen.queryByText('Community pantry packing')).not.toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show activities' }))

    expect(screen.getByText('Community pantry packing')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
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
    expect(await screen.findByText('Community pantry packing')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.queryByText('4 published')).not.toBeInTheDocument()
    expect(screen.getByText('3 Applicants')).toBeInTheDocument()
    expect(screen.getAllByText('0 Applicants')).toHaveLength(3)
    expect(screen.getAllByText('Review applications →')).toHaveLength(4)
    expect(screen.queryByText('Little readers, big futures')).not.toBeInTheDocument()
    expect(screen.queryByText('Vmatch')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Activities' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Organization' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '0' })
  })

  it('filters a coordinator’s activities by title and can clear the filters', async () => {
    renderAt('/organisation/activities', 'coordinator-neighbourhood')
    expect(await screen.findByText('Community pantry packing')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(screen.getByRole('dialog', { name: 'Filter activities' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Keywords'), { target: { value: 'GREEN' } })
    fireEvent.click(screen.getByRole('button', { name: 'Show activities' }))

    expect(screen.getByText('Grow a greener neighbourhood')).toBeInTheDocument()
    expect(screen.queryByText('Community pantry packing')).not.toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('0 Applicants')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show activities' }))

    expect(screen.getByText('Community pantry packing')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getAllByText('Review applications →')).toHaveLength(4)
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

  it('opens create activity and saves a new activity', async () => {
    renderAt('/organisation/activities', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'My activities' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add activity' }))
    expect(await screen.findByRole('heading', { name: 'Create an activity' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Activity title'), { target: { value: 'Weekend food drive' } })
    fireEvent.change(screen.getByLabelText('Venue / address'), {
      target: { value: 'Neighbourhood Hub, 125 Lai Chi Kok Road' },
    })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-11-15' } })
    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2026-11-15' } })
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '10:00' } })
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '13:00' } })
    fireEvent.change(screen.getByLabelText('Number of volunteers'), { target: { value: '8' } })
    fireEvent.click(screen.getByText('Community pantry'))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('heading', { name: 'Activity detail' })).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Weekend food drive' })).toBeInTheDocument()
    })
    const coverImage = document.querySelector('.h-44.w-full.rounded-xl.object-cover')
    expect(coverImage).toHaveAttribute('src', coverSrc('pantry'))
    expect(screen.getByText('No applicants yet.')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(/\/organisation\/activities\//)
  })

  it('opens pantry activity detail with sample applicants', async () => {
    renderAt('/organisation/activities/pantry-packing', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Activity detail' })).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Community pantry packing' })).toBeInTheDocument()
    })
    expect(screen.getAllByRole('link', { name: 'Review' })).toHaveLength(3)
    expect(screen.getByText('09:00 - 12:00')).toBeInTheDocument()
  })

  it('sends a volunteer away from create activity', async () => {
    renderAt('/organisation/activities/new', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
  })

  it('sends a volunteer away from activity detail', async () => {
    renderAt('/organisation/activities/pantry-packing', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
  })

  it('lets a volunteer apply to an open activity', async () => {
    renderAt('/volunteer/activities/greener-neighbourhood', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'Activity' })).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Grow a greener neighbourhood' })).toBeInTheDocument()
    })
    expect(await screen.findByText('No applications yet.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(screen.getByRole('dialog', { name: 'Apply to this activity' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    const activityDate = screen.getByRole('button', { name: 'Sunday, 25 Oct 2026' })
    expect(activityDate).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Saturday, 24 Oct 2026' })).toBeDisabled()
    expect(screen.queryByLabelText('Sunday, 25 Oct 2026 Preferred Start time')).not.toBeInTheDocument()
    fireEvent.click(activityDate)
    expect(screen.getByLabelText('Sunday, 25 Oct 2026 Preferred Start time')).toHaveValue('09:30')
    expect(screen.getByLabelText('Sunday, 25 Oct 2026 Preferred End time')).toHaveValue('11:30')
    fireEvent.click(screen.getByRole('button', { name: 'Remove date' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit application' }))
    expect(await screen.findByText('Choose at least one date to join.')).toBeInTheDocument()
    fireEvent.click(activityDate)
    fireEvent.change(screen.getByLabelText('Sunday, 25 Oct 2026 Preferred Start time'), {
      target: { value: '10:00' },
    })
    fireEvent.change(screen.getByLabelText('Sunday, 25 Oct 2026 Preferred End time'), {
      target: { value: '11:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit application' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Applied' })).toBeDisabled()
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findAllByText('Sun, 25 Oct 2026')).not.toHaveLength(0)
    expect(screen.getByText('applied')).toBeInTheDocument()
  })

  it('lets a coordinator open an applicant profile', async () => {
    renderAt('/organisation/activities/pantry-packing', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Activity detail' })).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Review' })).toHaveLength(3)
    })
    fireEvent.click(screen.getAllByRole('link', { name: 'Review' })[0])
    expect(await screen.findByRole('heading', { name: 'Applicant' })).toBeInTheDocument()
    expect(screen.getByText('Maya Chan')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/organisation/activities/pantry-packing/applicants/volunteer-maya',
    )
  })

  it('sends a volunteer away from the applicant screen', async () => {
    renderAt(
      '/organisation/activities/pantry-packing/applicants/volunteer-maya',
      'volunteer-maya',
    )
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument()
  })

  it('sends a coordinator away from the volunteer activity screen', async () => {
    renderAt('/volunteer/activities/greener-neighbourhood', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
  })
})
