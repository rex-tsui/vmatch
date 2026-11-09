import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { AuthProvider } from '../auth/AuthContext.jsx'
import { createLocalAccounts } from '../lib/accounts.js'
import { sampleVolunteerProfiles } from '../lib/timetable.js'

const { activityFixtures, volunteerFixtures } = vi.hoisted(() => ({
  volunteerFixtures: { current: null },
  activityFixtures: [
    {
      id: 'garden-18',
      dateKey: '2025-05-18',
      endDate: '2025-05-30',
      day: '18',
      month: 'MAY',
      title: 'Community garden morning',
      date: '18 May – 30 May 2025',
      time: '9:00 AM – 5:00 PM',
      startTime: '09:00',
      endTime: '17:00',
      place: 'Clissold Community Garden',
      spotsFilled: 0,
      capacity: 12,
    },
    {
      id: 'cleanup-22',
      dateKey: '2025-05-22',
      endDate: '2025-05-22',
      day: '22',
      month: 'MAY',
      title: 'Park clean-up afternoon',
      date: 'Thursday, 22 May 2025',
      time: '1:00 PM – 4:00 PM',
      startTime: '13:00',
      endTime: '16:00',
      place: 'Clissold Park',
      spotsFilled: 0,
      capacity: 20,
    },
    {
      id: 'workshop-30',
      dateKey: '2025-05-30',
      endDate: '2025-05-30',
      day: '30',
      month: 'MAY',
      title: 'Seedling workshop',
      date: 'Friday, 30 May 2025',
      time: '10:00 AM – 12:00 PM',
      startTime: '10:00',
      endTime: '12:00',
      place: 'Neighbourhood Collective',
      spotsFilled: 0,
      capacity: 8,
    },
  ],
}))

vi.mock('../lib/activityStore.js', () => ({
  createActivityStore: () => ({
    listForCoordinator: async () => activityFixtures,
    listPublished: async () => activityFixtures,
  }),
}))

vi.mock('../lib/shiftAssignments.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    createShiftAssignmentStore: () =>
      actual.createShiftAssignmentStore({ client: null, storage: window.localStorage }),
  }
})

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
  const applicantProfiles = () => volunteerFixtures.current ?? sampleVolunteerProfiles
  accounts.activities = {
    ...accounts.activities,
    async listApplicants(activityId) {
      const profiles = activityId === 'garden-18' ? applicantProfiles() : []
      return profiles.map((profile) => ({
        profileId: profile.id,
        name: profile.name,
        summary: '',
      }))
    },
    async getApplicantProfile(activityId, profileId) {
      const profile = applicantProfiles().find((item) => item.id === profileId)
      if (!profile || activityId !== 'garden-18') return null
      return {
        profileId,
        fullName: profile.name,
        about: profile.about ?? '',
        experience: profile.experience ?? '',
        districts: profile.districts ?? '',
        causes: profile.causes ?? '',
        skills: profile.skills ?? '',
        languages: profile.languages ?? '',
        days: profile.days ?? '',
        timeOfDay: profile.timeOfDay ?? '',
        availability: profile.availability ?? [],
      }
    },
  }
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
  volunteerFixtures.current = null
})

beforeEach(() => {
  window.localStorage.removeItem('vmatch.coordinator-shift-assignments')
  window.localStorage.removeItem('vmatch.coordinator-excluded-activity-shifts')
})

describe('timetable screens', () => {
  it('shows a volunteer only their assigned shifts on the read-only calendar', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'maya-shift',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          volunteerId: 'maya-patel',
          date: '2025-05-18',
          startTime: '09:00',
          endTime: '17:00',
          repeatUntil: null,
          remarks: 'Bring gloves',
        },
      ]),
    )
    renderAt('/volunteer/timetable', 'volunteer-maya')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument()
    expect(screen.getByText('See the shifts assigned to you.')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Assigned shifts' }).parentElement).toHaveTextContent('1'),
    )
    const assignedActivities = screen.getByRole('region', { name: 'Your assigned activities' })
    expect(
      within(assignedActivities).getByRole('heading', { name: 'Community garden morning' }),
    ).toBeInTheDocument()
    expect(within(assignedActivities).getByText('Sunday, May 18, 2025')).toBeInTheDocument()
    expect(within(assignedActivities).getByText('9:00 AM–5:00 PM')).toBeInTheDocument()
    expect(within(assignedActivities).getByText('Clissold Community Garden')).toBeInTheDocument()
    expect(within(assignedActivities).getByText('Remarks: Bring gloves')).toBeInTheDocument()
    expect(
      within(assignedActivities).getByRole('link', { name: /Community garden morning/ }),
    ).toHaveAttribute('href', '/volunteer/activities/garden-18')
    expect(screen.queryByText('Park clean-up afternoon')).not.toBeInTheDocument()
    expect(screen.queryByText('Seedling workshop')).not.toBeInTheDocument()
    const calendar = screen.getByRole('region', { name: 'May 2025 assigned shifts' })
    expect(calendar).toBeInTheDocument()
    expect(
      assignedActivities.compareDocumentPosition(calendar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add shift' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: '9:00 AM–5:00 PM, Community garden morning' }))
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/volunteer/activities/garden-18'),
    )
    expect(await screen.findByRole('heading', { name: 'Activity' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Timetable' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('main')).toHaveClass('overflow-y-auto', 'overscroll-none')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '0' })
    fireEvent.click(screen.getByRole('link', { name: 'Back to timetable' }))
    expect(await screen.findByTestId('location')).toHaveTextContent('/volunteer/timetable')
    fireEvent.click(screen.getByRole('link', { name: '9:00 AM–5:00 PM, Community garden morning' }))
    expect(await screen.findByRole('heading', { name: 'Activity' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Back to timetable' }))
    expect(await screen.findByTestId('location')).toHaveTextContent('/volunteer/timetable')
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

  it('shows a coordinator their activities and joined volunteers', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument()
    expect(screen.getByText('COORDINATOR WORKSPACE')).toBeInTheDocument()
    expect(await screen.findByText('3 activities')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Community garden morning' })).toBeInTheDocument()
    expect(screen.getByText('18 May – 30 May 2025')).toBeInTheDocument()
    expect(screen.getByText('9:00 AM – 5:00 PM')).toBeInTheDocument()
    expect(screen.getByText('Clissold Community Garden')).toBeInTheDocument()
    expect(screen.getByText('Capacity: 12 volunteers')).toBeInTheDocument()
    expect(await screen.findByText('Maya Patel')).toBeInTheDocument()
    expect(screen.getByText('Theo Clarke')).toBeInTheDocument()
    expect(screen.getByText('Aisha Khan')).toBeInTheDocument()
    const maya = within(screen.getByRole('button', { name: /Maya Patel/ }))
    expect(maya.getByText(/Weekdays: Saturday · Sunday/)).toBeInTheDocument()
    expect(maya.getByText(/Timeslot: Morning/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'SHIFT CALENDAR' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'May 2025' })).toBeInTheDocument()
    expect(
      screen.getByText('Calendar is read-only. Select Edit to manage shifts and volunteer assignments.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Timetable' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Organization' })).not.toHaveAttribute('aria-current')
  })

  it('shows at most three volunteers until See more is selected', async () => {
    volunteerFixtures.current = [
      ...sampleVolunteerProfiles,
      { id: 'sam-rivera', name: 'Sam Rivera', role: 'Volunteer' },
    ]
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')

    const volunteers = await screen.findByRole('heading', { name: 'Volunteer profiles' })
    const volunteerSection = volunteers.closest('section')
    expect(volunteerSection.querySelectorAll('ul > li > button')).toHaveLength(3)
    expect(within(volunteerSection).queryByText('Sam Rivera')).not.toBeInTheDocument()

    fireEvent.click(within(volunteerSection).getByRole('button', { name: 'See more' }))
    expect(volunteerSection.querySelectorAll('ul > li > button')).toHaveLength(4)
    expect(within(volunteerSection).getByText('Sam Rivera')).toBeInTheDocument()

    fireEvent.click(within(volunteerSection).getByRole('button', { name: 'See less' }))
    expect(volunteerSection.querySelectorAll('ul > li > button')).toHaveLength(3)
  })

  it('shows only applicants for the selected activity', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByText('Maya Patel')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Select an activity'), {
      target: { value: 'cleanup-22' },
    })

    expect(await screen.findByText('No volunteer profiles found.')).toBeInTheDocument()
    expect(screen.queryByText('Maya Patel')).not.toBeInTheDocument()
  })

  it('opens a volunteer profile with their skills, languages, and districts', async () => {
    volunteerFixtures.current = [
      {
        ...sampleVolunteerProfiles[0],
        districts: 'Database district',
        skills: 'Database skill',
        languages: 'Database language',
        causes: 'Database cause',
        days: 'Database weekday',
        timeOfDay: 'Database timeslot',
        about: 'Database about text',
        experience: 'Database experience',
      },
    ]
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    await screen.findByText('Maya Patel')

    fireEvent.click(screen.getByRole('button', { name: /Maya Patel/ }))

    const details = screen.getByRole('dialog', { name: 'Maya Patel' })
    expect(within(details).getByText('Preferred districts')).toBeInTheDocument()
    expect(within(details).getByText('Database district')).toBeInTheDocument()
    expect(within(details).getByText('Database skill')).toBeInTheDocument()
    expect(within(details).getByText('Database language')).toBeInTheDocument()
    expect(within(details).getByText('Preferred weekdays')).toBeInTheDocument()
    expect(within(details).getByText('Database weekday')).toBeInTheDocument()
    expect(within(details).getByText('Preferred timeslot')).toBeInTheDocument()
    expect(within(details).getByText('Database timeslot')).toBeInTheDocument()
    expect(within(details).getByText('Database cause')).toBeInTheDocument()
    expect(within(details).getByText('Database about text')).toBeInTheDocument()
    expect(within(details).getByText('Database experience')).toBeInTheDocument()

    fireEvent.click(within(details).getByRole('button', { name: 'Close volunteer details' }))
    expect(screen.queryByRole('dialog', { name: 'Maya Patel' })).not.toBeInTheDocument()
  })

  it('does not show activity schedule times as shift calendar assignments', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    expect(await screen.findByText('3 activities')).toBeInTheDocument()
    const calendar = await screen.findByRole(
      'region',
      { name: 'SHIFT CALENDAR' },
      { timeout: 5000 },
    )

    expect(
      within(calendar).queryByRole('button', { name: /Community garden morning/ }),
    ).not.toBeInTheDocument()
    expect(
      within(calendar).queryByRole('button', { name: /Park clean-up afternoon/ }),
    ).not.toBeInTheDocument()
    expect(
      within(calendar).queryByRole('button', { name: /Seedling workshop/ }),
    ).not.toBeInTheDocument()
  })

  it('shows a single-day activity as a day view with its fixed date', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    await screen.findByText('3 activities')
    fireEvent.change(screen.getByLabelText('Select an activity'), {
      target: { value: 'cleanup-22' },
    })

    const calendar = await screen.findByRole('region', { name: 'SHIFT CALENDAR' })
    expect(within(calendar).getByRole('heading', { name: 'Thursday, May 22, 2025' })).toBeInTheDocument()
    expect(within(calendar).getByText('One-day activity')).toBeInTheDocument()
    expect(within(calendar).queryByRole('button', { name: 'Previous month' })).not.toBeInTheDocument()
    expect(within(calendar).queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument()

    fireEvent.click(within(calendar).getByRole('button', { name: 'Edit' }))
    fireEvent.click(within(calendar).getByRole('button', { name: 'Add shift' }))
    expect(screen.getByLabelText('Date')).toHaveValue('2025-05-22')
    expect(screen.getByLabelText('Date')).toHaveAttribute('min', '2025-05-22')
    expect(screen.getByLabelText('Date')).toHaveAttribute('max', '2025-05-22')
    expect(screen.queryByLabelText('Repeat weekly')).not.toBeInTheDocument()
  })

  it('lets a coordinator assign a joined volunteer to a calendar date', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    expect(
      screen.getByRole('button', { name: 'Add shift on Wednesday, May 7' }),
    ).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Add shift on Sunday, May 18' }))
    expect(screen.getByRole('dialog', { name: 'Add shift' })).toBeInTheDocument()
    expect(screen.getByLabelText('Date')).toHaveValue('2025-05-18')
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBeNull()
    expect(
      screen.getByRole('button', {
        name: 'Edit shift: Maya Patel, 9:00–10:00 AM',
      }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"volunteerId":"maya-patel"',
    )
  })

  it('defaults the add shift date to today', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))

    expect(screen.getByLabelText('Date')).toHaveValue('2025-05-30')
    expect(screen.getByLabelText('Date')).toHaveAttribute('min', '2025-05-18')
    expect(screen.getByLabelText('Date')).toHaveAttribute('max', '2025-05-30')
  })

  it('auto-fills preferred times when a volunteer with matching availability is selected', async () => {
    volunteerFixtures.current = sampleVolunteerProfiles.map((profile) =>
      profile.id === 'theo-clarke'
        ? {
            ...profile,
            availability: [
              {
                date: '2025-05-30',
                startTime: '11:30',
                endTime: '13:30',
              },
            ],
          }
        : profile,
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))
    fireEvent.change(screen.getByLabelText('Volunteer'), {
      target: { value: 'theo-clarke' },
    })

    expect(screen.getByLabelText('Start time')).toHaveValue('11:30')
    expect(screen.getByLabelText('End time')).toHaveValue('13:30')
    expect(screen.getByText('Fri, May 30 · 11:30–13:30')).toBeInTheDocument()
  })

  it('warns when a shift is outside the volunteer preference but allows the coordinator to continue', async () => {
    volunteerFixtures.current = sampleVolunteerProfiles.map((profile) =>
      profile.id === 'theo-clarke'
        ? {
            ...profile,
            availability: [
              {
                date: '2025-05-30',
                startTime: '11:30',
                endTime: '13:30',
              },
            ],
          }
        : profile,
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))
    fireEvent.change(screen.getByLabelText('Volunteer'), {
      target: { value: 'theo-clarke' },
    })
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '10:30' } })
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '14:00' } })

    expect(screen.getByRole('status')).toHaveTextContent(
      'This shift is outside Theo Clarke’s preferred time of 11:30–13:30 on this date.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"startTime":"10:30","endTime":"14:00"',
    )
  })

  it('adds a weekly recurring shift with time and remarks', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))
    expect(screen.getByRole('dialog', { name: 'Add shift' })).toBeInTheDocument()
    expect(screen.getByLabelText('Start time')).toHaveAttribute('type', 'time')
    expect(screen.getByLabelText('End time')).toHaveAttribute('type', 'time')
    fireEvent.change(screen.getByLabelText('Volunteer'), { target: { value: 'theo-clarke' } })
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2025-05-18' } })
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '13:30' } })
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '15:30' } })
    fireEvent.click(screen.getByLabelText('Repeat weekly'))
    expect(screen.getByLabelText('Repeat until')).toHaveValue('2025-05-25')
    expect(screen.getByLabelText('Repeat until')).toHaveAttribute('max', '2025-05-30')
    fireEvent.change(screen.getByLabelText('Repeat until'), {
      target: { value: '2025-05-30' },
    })
    fireEvent.change(screen.getByLabelText('Remarks'), {
      target: { value: 'Bring gardening gloves' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBeNull()
    expect(
      screen.getAllByRole('button', {
        name: 'Edit shift: Theo Clarke, 1:30–3:30 PM',
      }),
    ).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"repeatUntil":"2025-05-30"',
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"time":"1:30–3:30 PM"',
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"remarks":"Bring gardening gloves"',
    )
  })

  it('does not constrain shift times to the selected activity time range', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))

    const startTime = screen.getByLabelText('Start time')
    const endTime = screen.getByLabelText('End time')
    expect(startTime).toHaveValue('09:00')
    expect(endTime).toHaveValue('10:00')
    expect(startTime).not.toHaveAttribute('min')
    expect(startTime).not.toHaveAttribute('max')
    expect(endTime).not.toHaveAttribute('min')
    expect(endTime).not.toHaveAttribute('max')
  })

  it('shows add-shift time fields when activity times include seconds', async () => {
    const garden = activityFixtures.find((activity) => activity.id === 'garden-18')
    const originalTimes = [garden.startTime, garden.endTime]
    garden.startTime = '09:00:00'
    garden.endTime = '17:00:00'

    try {
      renderAt('/organisation/timetable', 'coordinator-neighbourhood')
      fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
      await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
      fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))

      expect(screen.getByLabelText('Start time')).toHaveValue('09:00')
      expect(screen.getByLabelText('End time')).toHaveValue('10:00')
      expect(screen.getByLabelText('Start time')).not.toHaveAttribute('min')
      expect(screen.getByLabelText('Start time')).not.toHaveAttribute('max')
      expect(screen.getByLabelText('End time')).not.toHaveAttribute('min')
      expect(screen.getByLabelText('End time')).not.toHaveAttribute('max')
    } finally {
      garden.startTime = originalTimes[0]
      garden.endTime = originalTimes[1]
    }
  })

  it('allows shift times outside the activity hours but requires the start to be earlier than the end', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2025-05-18' } })
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '18:00' } })
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '20:00' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(
      screen.getByRole('button', { name: 'Edit shift: Maya Patel, 6:00–8:00 PM' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2025-05-19' } })
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '18:00' } })
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '17:00' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))

    expect(screen.getByRole('dialog', { name: 'Add shift' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('End time must be after start time.')
  })

  it('shows all shifts for a date when a coordinator opens a shift marker', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'maya-patel',
          time: '9:00–10:00 AM',
          remarks: 'Bring gloves',
        },
        {
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'theo-clarke',
          time: '10:30–11:30 AM',
          remarks: 'Meet at the south gate',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    const calendar = await screen.findByRole('region', { name: 'SHIFT CALENDAR' })
    expect(
      await within(calendar).findByRole('button', { name: 'Maya Patel, 9:00–10:00 AM' }),
    ).toBeInTheDocument()
    expect(
      within(calendar).getByRole('button', { name: 'Theo Clarke, 10:30–11:30 AM' }),
    ).toBeInTheDocument()
    fireEvent.click(within(calendar).getByRole('button', { name: 'Maya Patel, 9:00–10:00 AM' }))

    expect(screen.getByRole('dialog', { name: 'Shift details' })).toBeInTheDocument()
    expect(screen.getByText('Maya Patel · Volunteer')).toBeInTheDocument()
    expect(screen.getByText('Theo Clarke · Volunteer')).toBeInTheDocument()
    expect(screen.getByText('Remarks: Bring gloves')).toBeInTheDocument()
    expect(screen.getByText('Remarks: Meet at the south gate')).toBeInTheDocument()
  })

  it('shows only shifts for the selected activity in its calendar', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'garden-shift',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'theo-clarke',
          startTime: '09:00',
          endTime: '10:00',
        },
        {
          id: 'cleanup-shift',
          user_id: 'coordinator-neighbourhood',
          activityId: 'cleanup-22',
          date: '2025-05-18',
          volunteerId: 'maya-patel',
          startTime: '10:00',
          endTime: '11:00',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    const calendar = await screen.findByRole('region', { name: 'SHIFT CALENDAR' })

    expect(
      await within(calendar).findByRole('button', { name: 'Theo Clarke, 9:00–10:00 AM' }),
    ).toBeInTheDocument()
    expect(
      within(calendar).queryByRole('button', { name: 'Maya Patel, 10:00–11:00 AM' }),
    ).not.toBeInTheDocument()
  })

  it('opens and saves edits for an assigned shift in calendar edit mode', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'shift-local-1',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'maya-patel',
          startTime: '09:00',
          endTime: '10:00',
          time: '9:00–10:00 AM',
          repeatUntil: null,
          remarks: 'Bring gloves',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(
      (await screen.findAllByRole('button', {
        name: 'Edit shift: Maya Patel, 9:00–10:00 AM',
      }))[0],
    )

    expect(screen.getByRole('dialog', { name: 'Edit shift' })).toBeInTheDocument()
    expect(screen.getByLabelText('Volunteer')).toHaveValue('maya-patel')
    expect(screen.getByLabelText('Date')).toHaveValue('2025-05-18')
    fireEvent.change(screen.getByLabelText('Remarks'), { target: { value: 'Bring gloves and water' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"remarks":"Bring gloves"',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"remarks":"Bring gloves and water"',
    )
  })

  it('allows editing a shift to times outside the activity hours', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'shift-local-hours',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'maya-patel',
          startTime: '09:00',
          endTime: '10:00',
          time: '9:00–10:00 AM',
          repeatUntil: null,
          remarks: '',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(
      (await screen.findAllByRole('button', {
        name: 'Edit shift: Maya Patel, 9:00–10:00 AM',
      }))[0],
    )
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '18:00' } })
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '20:00' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"startTime":"18:00","endTime":"20:00"',
    )
  })

  it('stages shift deletion from the edit popup and deletes it on save', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'shift-local-delete',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'maya-patel',
          startTime: '09:00',
          endTime: '10:00',
          time: '9:00–10:00 AM',
          repeatUntil: '2025-05-30',
          remarks: 'Bring gloves',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(
      (await screen.findAllByRole('button', {
        name: 'Edit shift: Maya Patel, 9:00–10:00 AM',
      }))[0],
    )
    fireEvent.click(screen.getByRole('button', { name: 'Delete shift' }))

    expect(
      screen.getByRole('alertdialog', { name: 'Delete shift?' }),
    ).toHaveTextContent('all of its weekly repeats')
    fireEvent.click(
      within(screen.getByRole('alertdialog', { name: 'Delete shift?' })).getByRole('button', {
        name: 'Delete shift',
      }),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      'shift-local-delete',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBe('[]')
  })

  it('shows delete for a saved shift and removes it from the timetable on save', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'shift-local-delete',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'maya-patel',
          startTime: '09:00',
          endTime: '17:00',
          time: '9:00 AM – 5:00 PM',
          repeatUntil: null,
          remarks: '',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(
      (await screen.findAllByRole('button', {
        name: 'Edit shift: Maya Patel, 9:00 AM – 5:00 PM',
      }))[0],
    )

    expect(screen.getByRole('dialog', { name: 'Edit shift' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete shift' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete shift' }))
    fireEvent.click(
      within(screen.getByRole('alertdialog', { name: 'Delete shift?' })).getByRole('button', {
        name: 'Delete shift',
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBe('[]')
    expect(
      screen.queryByRole('button', {
        name: 'Edit shift: Maya Patel, 9:00 AM – 5:00 PM',
      }),
    ).not.toBeInTheDocument()
  })

  it('confirms before leaving with unsaved calendar changes', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift on Sunday, May 18' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    fireEvent.click(screen.getByRole('link', { name: 'Activities' }))

    expect(screen.getByRole('alertdialog', { name: 'Leave without saving?' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/organisation/timetable')
    fireEvent.click(screen.getByRole('button', { name: 'Leave without saving' }))

    expect(await screen.findByTestId('location')).toHaveTextContent('/organisation/activities')
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBeNull()
  })

  it('opens the edit window for a saved shift assigned to an activity', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'shift-local-edit',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-18',
          volunteerId: 'maya-patel',
          startTime: '09:00',
          endTime: '17:00',
          time: '9:00 AM – 5:00 PM',
          repeatUntil: null,
          remarks: '',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Edit shift: Maya Patel, 9:00 AM – 5:00 PM',
      }),
    )

    expect(screen.getByRole('dialog', { name: 'Edit shift' })).toBeInTheDocument()
    expect(screen.getByLabelText('Volunteer')).toHaveValue('maya-patel')
    expect(screen.getByLabelText('Date')).toHaveValue('2025-05-18')
    expect(screen.getByLabelText('Start time')).toHaveValue('09:00')
    expect(screen.getByLabelText('End time')).toHaveValue('17:00')
    fireEvent.change(screen.getByLabelText('Remarks'), {
      target: { value: 'Use the side entrance' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"remarks":""',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"remarks":"Use the side entrance"',
    )
  })

  it('opens the coordinator timetable from Organization', async () => {
    renderAt('/organisation', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Organization' })).toBeInTheDocument()
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '2' })
    fireEvent.click(screen.getByRole('link', { name: 'Timetable' }))
    expect(await screen.findByRole('heading', { name: 'Community garden morning' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/organisation/timetable')
    expect(document.querySelector('.nav-tabs')).toHaveStyle({ '--nav-index': '1' })
    expect(screen.getByRole('heading', { name: 'May 2025' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByRole('heading', { name: 'June 2025' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Select an activity'), {
      target: { value: 'cleanup-22' },
    })
    expect(screen.getByRole('heading', { name: 'Park clean-up afternoon' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Thursday, May 22, 2025' })).toBeInTheDocument()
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
