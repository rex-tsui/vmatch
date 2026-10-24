export const volunteerShifts = [
  {
    id: 'garden-18',
    day: '18',
    month: 'MAY',
    cause: 'ENVIRONMENT',
    title: 'Community garden morning',
    organisation: 'Green Block Collective',
    place: 'Clissold Community Garden',
    when: 'Sun, 18 May · 09:00–12:00',
  },
  {
    id: 'reading-24',
    day: '24',
    month: 'MAY',
    cause: 'EDUCATION',
    title: 'Saturday reading club',
    organisation: 'Bright Futures',
    place: 'Dalston Library',
    when: 'Sat, 24 May · 10:30–12:00',
  },
  {
    id: 'food-bank-02',
    day: '02',
    month: 'JUN',
    cause: 'FOOD SECURITY',
    title: 'Food bank evening shift',
    organisation: 'The Shared Table',
    place: 'Camden Community Hall',
    when: 'Mon, 2 Jun · 17:30–20:00',
  },
]

export const volunteerAssignedDays = [18, 24]

export const may2025Weeks = [
  [null, null, null, 1, 2, 3, 4],
  [5, 6, 7, 8, 9, 10, 11],
  [12, 13, 14, 15, 16, 17, 18],
  [19, 20, 21, 22, 23, 24, 25],
  [26, 27, 28, 29, 30, 31, null],
]

export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const coordinatorWeek = [
  { label: 'Mon', date: '12' },
  { label: 'Tue', date: '13' },
  { label: 'Wed', date: '14' },
  { label: 'Thu', date: '15' },
  { label: 'Fri', date: '16' },
  { label: 'Sat', date: '17' },
  { label: 'Sun', date: '18', time: '09:00' },
]

export const coordinatorActivities = [
  {
    id: 'garden-18',
    dateKey: '2025-05-18',
    day: '18',
    month: 'MAY',
    title: 'Community garden morning',
    date: 'Sunday, 18 May',
    time: '9:00 AM – 5:00 PM',
    place: 'Clissold Community Garden',
    spotsFilled: 8,
    capacity: 12,
    volunteers: [
      { id: 'maya-patel', name: 'Maya Patel', role: 'General volunteer' },
      { id: 'theo-clarke', name: 'Theo Clarke', role: 'Garden lead' },
      { id: 'aisha-khan', name: 'Aisha Khan', role: 'General volunteer' },
    ],
  },
  {
    id: 'cleanup-22',
    dateKey: '2025-05-22',
    day: '22',
    month: 'MAY',
    title: 'Park clean-up afternoon',
    date: 'Thursday, 22 May',
    time: '1:00 PM – 4:00 PM',
    place: 'Clissold Park',
    spotsFilled: 14,
    capacity: 20,
    volunteers: [{ id: 'theo-clarke', name: 'Theo Clarke', role: 'Garden lead' }],
  },
  {
    id: 'workshop-30',
    dateKey: '2025-05-30',
    day: '30',
    month: 'MAY',
    title: 'Seedling workshop',
    date: 'Friday, 30 May',
    time: '10:00 AM – 12:00 PM',
    place: 'Neighbourhood Collective',
    spotsFilled: 6,
    capacity: 8,
    volunteers: [{ id: 'aisha-khan', name: 'Aisha Khan', role: 'General volunteer' }],
  },
]
