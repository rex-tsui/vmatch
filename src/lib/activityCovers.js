import coastPhoto from '../assets/activity-coast.jpg'
import gardenPhoto from '../assets/activity-garden.jpg'
import pantryPhoto from '../assets/activity-pantry.jpg'
import readersPhoto from '../assets/activity-readers.jpg'
import seniorsPhoto from '../assets/activity-seniors.jpg'

export const ACTIVITY_COVERS = [
  { id: 'pantry', label: 'Community pantry', src: pantryPhoto },
  { id: 'garden', label: 'Neighbourhood garden', src: gardenPhoto },
  { id: 'seniors', label: 'Tea with seniors', src: seniorsPhoto },
  { id: 'coast', label: 'Coastal clean-up', src: coastPhoto },
  { id: 'readers', label: 'Little readers', src: readersPhoto },
]

const coverById = new Map(ACTIVITY_COVERS.map((cover) => [cover.id, cover.src]))

export function coverSrc(id) {
  if (!id) return null
  return coverById.get(id) ?? null
}
