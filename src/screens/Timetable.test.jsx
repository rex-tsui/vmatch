import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { AuthProvider } from '../auth/AuthContext.jsx'
import { createLocalAccounts } from '../lib/accounts.js'

vi.mock('../lib/shiftAssignments.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    createShiftAssignmentStore: () =>
      actual.createShiftAssignmentStore({ client: null, storage: window.localStorage }),
  }
})

vi.mock('../lib/volunteers.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    createVolunteerStore: () => actual.createVolunteerStore({ client: null }),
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
    expect(screen.queryByText('Park clean-up afternoon')).not.toBeInTheDocument()
    expect(screen.queryByText('Seedling workshop')).not.toBeInTheDocument()
    const calendar = screen.getByRole('region', { name: 'May 2025 assigned shifts' })
    expect(calendar).toBeInTheDocument()
    expect(
      assignedActivities.compareDocumentPosition(calendar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add shift' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '9:00 AM–5:00 PM, Community garden morning' }))
    const details = screen.getByRole('dialog', { name: 'Community garden morning' })
    expect(details).toBeInTheDocument()
    expect(within(details).getAllByText('Sunday, May 18, 2025')).toHaveLength(2)
    expect(within(details).getByText('Clissold Community Garden')).toBeInTheDocument()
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

  it('shows a coordinator their activities and joined volunteers', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument()
    expect(screen.getByText('COORDINATOR WORKSPACE')).toBeInTheDocument()
    expect(screen.getByText('3 active')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Community garden morning' })).toBeInTheDocument()
    expect(screen.getByText('Sunday, 18 May 2025')).toBeInTheDocument()
    expect(screen.getByText('9:00 AM – 5:00 PM')).toBeInTheDocument()
    expect(screen.getByText('Clissold Community Garden')).toBeInTheDocument()
    expect(screen.getByText('8 of 12 spots filled')).toBeInTheDocument()
    expect(await screen.findByText('Maya Patel')).toBeInTheDocument()
    expect(screen.getByText('Theo Clarke')).toBeInTheDocument()
    expect(screen.getByText('Aisha Khan')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'SHIFT CALENDAR' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'May 2025' })).toBeInTheDocument()
    expect(
      screen.getByText('Calendar is read-only. Select Edit to manage shifts and volunteer assignments.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Timetable' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Organization' })).not.toHaveAttribute('aria-current')
  })

  it('does not show activity schedule times as shift calendar assignments', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    const calendar = screen.getByRole('region', { name: 'SHIFT CALENDAR' })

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

  it('lets a coordinator assign a joined volunteer to a calendar date', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift on Wednesday, May 7' }))
    expect(screen.getByRole('dialog', { name: 'Add shift' })).toBeInTheDocument()
    expect(screen.getByLabelText('Date')).toHaveValue('2025-05-07')
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBeNull()
    expect(
      screen.getByRole('button', {
        name: 'Edit shift: 9:00–10:00 AM, Community garden morning',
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
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))

    const today = new Date()
    const expectedDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-')
    expect(screen.getByLabelText('Date')).toHaveValue(expectedDate)
  })

  it('adds a weekly recurring shift with time and remarks', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }))
    expect(screen.getByRole('dialog', { name: 'Add shift' })).toBeInTheDocument()
    expect(screen.getByLabelText('Start time').tagName).toBe('SELECT')
    expect(screen.getByLabelText('End time').tagName).toBe('SELECT')
    fireEvent.change(screen.getByLabelText('Volunteer'), { target: { value: 'theo-clarke' } })
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2025-05-07' } })
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '13:30' } })
    expect(
      screen.getByLabelText('End time').querySelector('option[value="13:00"]'),
    ).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '15:30' } })
    fireEvent.click(screen.getByLabelText('Repeat weekly'))
    expect(screen.getByLabelText('Repeat until')).toHaveValue('2025-05-14')
    fireEvent.change(screen.getByLabelText('Repeat until'), {
      target: { value: '2025-05-21' },
    })
    fireEvent.change(screen.getByLabelText('Remarks'), {
      target: { value: 'Bring gardening gloves' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBeNull()
    expect(
      screen.getAllByRole('button', {
        name: 'Edit shift: 1:30–3:30 PM, Community garden morning',
      }),
    ).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"repeatUntil":"2025-05-21"',
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"time":"1:30–3:30 PM"',
    )
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toContain(
      '"remarks":"Bring gardening gloves"',
    )
  })

  it('shows all shifts for a date when a coordinator opens a shift marker', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          activityId: 'garden-18',
          date: '2025-05-07',
          volunteerId: 'maya-patel',
          time: '9:00–10:00 AM',
          remarks: 'Bring gloves',
        },
        {
          activityId: 'garden-18',
          date: '2025-05-07',
          volunteerId: 'theo-clarke',
          time: '10:30–11:30 AM',
          remarks: 'Meet at the south gate',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    await screen.findByRole('button', {
      name: '9:00–10:00 AM, Community garden morning',
    })
    fireEvent.click(
      screen.getByRole('button', { name: '9:00–10:00 AM, Community garden morning' }),
    )

    expect(screen.getByRole('dialog', { name: 'Shift details' })).toBeInTheDocument()
    expect(screen.getByText('Maya Patel · Volunteer')).toBeInTheDocument()
    expect(screen.getByText('Theo Clarke · Volunteer')).toBeInTheDocument()
    expect(screen.getByText('Remarks: Bring gloves')).toBeInTheDocument()
    expect(screen.getByText('Remarks: Meet at the south gate')).toBeInTheDocument()
  })

  it('opens and saves edits for an assigned shift in calendar edit mode', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'shift-local-1',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-07',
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
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(
      (await screen.findAllByRole('button', {
        name: 'Edit shift: 9:00–10:00 AM, Community garden morning',
      }))[0],
    )

    expect(screen.getByRole('dialog', { name: 'Edit shift' })).toBeInTheDocument()
    expect(screen.getByLabelText('Volunteer')).toHaveValue('maya-patel')
    expect(screen.getByLabelText('Date')).toHaveValue('2025-05-07')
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

  it('stages shift deletion from the edit popup and deletes it on save', async () => {
    window.localStorage.setItem(
      'vmatch.coordinator-shift-assignments',
      JSON.stringify([
        {
          id: 'shift-local-delete',
          user_id: 'coordinator-neighbourhood',
          activityId: 'garden-18',
          date: '2025-05-07',
          volunteerId: 'maya-patel',
          startTime: '09:00',
          endTime: '10:00',
          time: '9:00–10:00 AM',
          repeatUntil: '2025-05-21',
          remarks: 'Bring gloves',
        },
      ]),
    )
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(
      (await screen.findAllByRole('button', {
        name: 'Edit shift: 9:00–10:00 AM, Community garden morning',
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

  it('shows delete for an activity-based shift and removes it from the timetable on save', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(
      (await screen.findAllByRole('button', {
        name: 'Edit shift: 9:00 AM – 5:00 PM, Community garden morning',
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
    expect(
      window.localStorage.getItem('vmatch.coordinator-excluded-activity-shifts'),
    ).toBeNull(    )

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(
      window.localStorage.getItem('vmatch.coordinator-excluded-activity-shifts'),
    ).toContain('"activityId":"garden-18"')
    expect(
      screen.queryByRole('button', {
        name: 'Edit shift: 9:00 AM – 5:00 PM, Community garden morning',
      }),
    ).not.toBeInTheDocument()
  })

  it('confirms before leaving with unsaved calendar changes', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shift' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Add shift on Wednesday, May 7' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    fireEvent.click(screen.getByRole('link', { name: 'Activities' }))

    expect(screen.getByRole('alertdialog', { name: 'Leave without saving?' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/organisation/timetable')
    fireEvent.click(screen.getByRole('button', { name: 'Leave without saving' }))

    expect(await screen.findByTestId('location')).toHaveTextContent('/organisation/activities')
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBeNull()
  })

  it('opens the edit window for a shift already shown by an activity', async () => {
    renderAt('/organisation/timetable', 'coordinator-neighbourhood')
    expect(await screen.findByRole('heading', { name: 'Timetable' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Edit shift: 9:00 AM – 5:00 PM, Community garden morning',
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
    expect(window.localStorage.getItem('vmatch.coordinator-shift-assignments')).toBeNull()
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
    expect(screen.getByRole('heading', { name: 'May 2025' })).toBeInTheDocument()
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
    expect(await screen.findByRole('heading', { name: /A little time/i })).toBeInTheDocument()
  })
})
