import { useCallback, useRef, useState } from 'react'

export function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
}

export function storySlot(index, current, count) {
  const previous = (current - 1 + count) % count
  const next = (current + 1) % count
  if (index === current) return 0
  if (index === next) return 1
  if (index === previous) return -1
  return null
}

export function storyIndexAfterSwipe(current, deltaX, count, threshold = 40) {
  if (Math.abs(deltaX) < threshold) return current
  if (deltaX < 0) return (current + 1) % count
  return (current - 1 + count) % count
}

const swipeThresholdPx = 40

const storySlideMotion =
  'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'

export function storyTranslateClass(slot, instant) {
  const motion = instant ? 'transition-none' : storySlideMotion
  const translate =
    slot === -1
      ? '-translate-x-full'
      : slot === 0
        ? 'translate-x-0'
        : slot === 1
          ? 'translate-x-full'
          : '-translate-x-[200%]'
  return `${motion} ${translate}`
}

function storyPlacement(voiceIndex, current, previous, count) {
  const slot = storySlot(voiceIndex, current, count)
  const prevSlot = storySlot(voiceIndex, previous, count)
  const jumped = prevSlot != null && slot != null && Math.abs(slot - prevSlot) > 1
  const crossedEdge = (prevSlot == null) !== (slot == null)
  const instant = prefersReducedMotion() || jumped || crossedEdge
  return {
    slot,
    translateClass: storyTranslateClass(slot, instant),
    hidden: slot == null,
    visible: slot === 0,
  }
}

export function useStoryReel(count) {
  const [index, setIndex] = useState(0)
  const [previousIndex, setPreviousIndex] = useState(0)
  const indexRef = useRef(0)
  const swipeStartXRef = useRef(null)

  const select = useCallback((next) => {
    setPreviousIndex(indexRef.current)
    indexRef.current = next
    setIndex(next)
  }, [])

  const placement = useCallback(
    (voiceIndex) => storyPlacement(voiceIndex, index, previousIndex, count),
    [index, previousIndex, count],
  )

  const step = useCallback(
    (delta) => {
      select((indexRef.current + delta + count) % count)
    },
    [count, select],
  )

  const swipeHandlers = {
    onKeyDown: (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        step(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        step(1)
      }
    },
    onPointerDown: (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      swipeStartXRef.current = event.clientX
      event.currentTarget.setPointerCapture?.(event.pointerId)
    },
    onPointerUp: (event) => {
      const startX = swipeStartXRef.current
      swipeStartXRef.current = null
      if (startX == null) return
      const next = storyIndexAfterSwipe(indexRef.current, event.clientX - startX, count, swipeThresholdPx)
      if (next !== indexRef.current) select(next)
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    },
    onPointerCancel: () => {
      swipeStartXRef.current = null
    },
  }

  return { index, select, placement, swipeHandlers }
}
