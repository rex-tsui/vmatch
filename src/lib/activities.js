import coastPhoto from '../assets/activity-coast.jpg'
import gardenPhoto from '../assets/activity-garden.jpg'
import pantryPhoto from '../assets/activity-pantry.jpg'
import readersPhoto from '../assets/activity-readers.jpg'
import seniorsPhoto from '../assets/activity-seniors.jpg'

const organisation = 'Neighbourhood Collective'

export const openActivities = [
  {
    id: 'pantry-packing',
    cause: 'FOOD SECURITY',
    title: 'Community pantry packing',
    organisation,
    district: 'Sham Shui Po',
    when: 'Sat, 24 Oct · 09:00–12:00',
    applicants: 3,
    published: true,
    photo: pantryPhoto,
  },
  {
    id: 'greener-neighbourhood',
    cause: 'ENVIRONMENT',
    title: 'Grow a greener neighbourhood',
    organisation,
    district: 'Kowloon City',
    when: 'Sun, 25 Oct · 09:30–11:30',
    applicants: 6,
    published: true,
    photo: gardenPhoto,
  },
  {
    id: 'tea-and-stories',
    cause: 'OLDER ADULTS',
    title: 'Tea & stories with seniors',
    organisation,
    district: 'Sham Shui Po',
    when: 'Sat, 31 Oct · 14:00–16:00',
    applicants: 4,
    published: true,
    photo: seniorsPhoto,
  },
  {
    id: 'cleaner-coast',
    cause: 'ENVIRONMENT',
    title: 'A cleaner coast, together',
    organisation,
    district: 'Sai Kung',
    when: 'Sun, 1 Nov · 08:30–11:00',
    applicants: 8,
    published: true,
    photo: coastPhoto,
  },
  {
    id: 'little-readers',
    cause: 'EDUCATION',
    title: 'Little readers, big futures',
    organisation,
    district: 'Kowloon City',
    when: 'Sat, 7 Nov · 10:00–12:00',
    applicants: null,
    published: false,
    photo: readersPhoto,
  },
]

export const publishedActivities = openActivities.filter((activity) => activity.published)
