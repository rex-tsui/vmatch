import beachPhoto from '../../assets/home-beach.jpg'
import nicolaHarrisAvatar from '../../assets/nicola-harris.jpg'
import gardenPhoto from '../../assets/home-garden.jpg'
import treesPhoto from '../../assets/home-trees.jpg'
import katyFullerAvatar from '../../assets/katy-fuller.jpg'
import ollySchroederAvatar from '../../assets/olly-schroeder.jpg'

export const causeFilters = ['Environment', 'Food security', 'Older adults']

export const communityVoices = [
  {
    id: 'partner',
    quote: "We needed help for Saturday's pantry. We listed the shift on Vmatch. Neighbours came, and we packed it all.",
    name: 'Elena Ho',
    role: 'Coordinator',
    organisation: 'Sham Shui Po Community Centre',
    avatar: nicolaHarrisAvatar,
  },
  {
    id: 'coordinator',
    quote: 'When I have an activity, I post it. People sign up on Vmatch themselves. Then I can see who is coming.',
    name: 'Alex Wong',
    role: 'Coordinator',
    organisation: 'Neighbourhood Collective',
    avatar: ollySchroederAvatar,
  },
  {
    id: 'volunteer',
    quote:
      'I look for a free morning on Vmatch. If it fits my week, I just join. A morning of help feels worthwhile.',
    name: 'Maya Chan',
    role: 'Volunteer',
    organisation: null,
    avatar: katyFullerAvatar,
  },
]

export const homeActivities = [
  {
    id: 'community-garden',
    title: 'Community garden morning',
    district: 'Sham Shui Po',
    date: 'Wed, 18 Jun',
    time: '08:30',
    cause: 'Environment',
    keywords: 'garden gardening',
    photo: gardenPhoto,
    alt: 'Three people planting flowers in a community garden',
  },
  {
    id: 'plant-trees',
    title: 'Plant trees for tomorrow',
    district: 'Kowloon City',
    date: 'Sun, 15 Jun',
    time: '10:30',
    cause: 'Environment',
    keywords: 'tree planting',
    photo: treesPhoto,
    alt: 'Two volunteers holding shovels outdoors',
  },
  {
    id: 'beach-clean',
    title: 'Brighton Beach Clean-Up',
    district: 'Sai Kung',
    date: 'Sat, 14 Jun',
    time: '09:00',
    cause: 'Environment',
    keywords: 'beach clean',
    photo: beachPhoto,
    alt: 'Volunteers collecting litter along a beach',
  },
]

export function matchesQuery(activity, query) {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = `${activity.title} ${activity.district} ${activity.cause} ${activity.keywords}`.toLowerCase()
  return words.some((word) => haystack.includes(word))
}

export function filterHomeActivities(activities, { query, cause }) {
  return activities.filter((activity) => {
    const causeMatches = cause === 'All' || activity.cause === cause
    return causeMatches && matchesQuery(activity, query)
  })
}
