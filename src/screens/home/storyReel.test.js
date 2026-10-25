import { describe, expect, it } from 'vitest'
import { storyIndexAfterSwipe, storySlot } from './storyReel.js'

describe('storyReel', () => {
  it('places current, next, and previous slots for three stories', () => {
    const count = 3
    const current = 1
    expect(storySlot(1, current, count)).toBe(0)
    expect(storySlot(2, current, count)).toBe(1)
    expect(storySlot(0, current, count)).toBe(-1)
    expect(storySlot(0, 0, count)).toBe(0)
    expect(storySlot(1, 0, count)).toBe(1)
    expect(storySlot(2, 0, count)).toBe(-1)
  })

  it('advances or rewinds on swipe distance', () => {
    expect(storyIndexAfterSwipe(0, -50, 3)).toBe(1)
    expect(storyIndexAfterSwipe(1, 50, 3)).toBe(0)
    expect(storyIndexAfterSwipe(1, -10, 3)).toBe(1)
  })
})
