import { describe, expect, it } from 'vitest'
import { filterHomeActivities, homeActivities, matchesQuery } from './catalogue.js'

describe('guest home catalogue', () => {
  it('matches activities by query words', () => {
    const trees = homeActivities.find((activity) => activity.id === 'plant-trees')
    expect(matchesQuery(trees, 'trees')).toBe(true)
    expect(matchesQuery(trees, 'pantry')).toBe(false)
  })

  it('filters by cause and query together', () => {
    const results = filterHomeActivities(homeActivities, { query: 'garden', cause: 'Environment' })
    expect(results.map((activity) => activity.id)).toEqual(['community-garden'])
  })
})
