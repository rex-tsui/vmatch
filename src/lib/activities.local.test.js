import { describe, expect, it } from 'vitest'
import { coverSrc } from './activityCovers.js'
import { createLocalAccounts } from './accounts.js'

function memoryStorage() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  }
}

describe('local activities', () => {
  it('roundtrips create and getById', async () => {
    const accounts = createLocalAccounts(memoryStorage())
    const created = await accounts.activities.create(
      {
        title: 'Weekend food drive',
        description: 'Help',
        place: 'Hub',
        causeId: null,
        districtId: null,
        startDate: '2026-11-15',
        endDate: '2026-11-15',
        startTime: '10:00',
        endTime: '13:00',
        capacity: 8,
        published: true,
        coverKey: 'garden',
      },
      { organisationName: 'Org' },
    )
    const found = await accounts.activities.getById(created.id)
    expect(found?.title).toBe('Weekend food drive')
    expect(found?.coverKey).toBe('garden')
    expect(found?.photo).toBe(coverSrc('garden'))
  })
})
