import { describe, expect, it } from 'vitest'
import { storyIndexAfterSwipe, storySlot, storyTranslateClass } from './storyReel.js'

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

  it('maps slide slots to translate utilities', () => {
    expect(storyTranslateClass(0, false)).toContain('translate-x-0')
    expect(storyTranslateClass(1, false)).toContain('translate-x-full')
    expect(storyTranslateClass(-1, true)).toContain('transition-none')
  })
})
