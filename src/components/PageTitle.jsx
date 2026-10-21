import { useEffect, useMemo, useRef, useState } from 'react'
import { PageTitleContext } from './pageTitleContext.js'
import { usePageTitle } from './usePageTitle.js'

export function PageTitleProvider({ children }) {
  const [title, setTitle] = useState('')
  const [pinned, setPinned] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)
  const value = useMemo(
    () => ({ title, pinned, headerHeight, setTitle, setPinned, setHeaderHeight }),
    [title, pinned, headerHeight],
  )
  return <PageTitleContext.Provider value={value}>{children}</PageTitleContext.Provider>
}

export function PageTitle({ children }) {
  const ref = useRef(null)
  const pageTitle = usePageTitle()
  const setTitle = pageTitle?.setTitle
  const setPinned = pageTitle?.setPinned
  const headerHeight = pageTitle?.headerHeight ?? 0

  useEffect(() => {
    if (!setTitle || !setPinned) return undefined
    setTitle(children)
    return () => {
      setTitle('')
      setPinned(false)
    }
  }, [children, setPinned, setTitle])

  useEffect(() => {
    const node = ref.current
    if (!node || !setPinned || typeof IntersectionObserver === 'undefined') return undefined
    const root = node.closest('main')
    const observer = new IntersectionObserver(
      ([entry]) => {
        setPinned(!entry.isIntersecting)
      },
      { root, threshold: 0, rootMargin: root ? '0px' : `-${headerHeight}px 0px 0px 0px` },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [headerHeight, setPinned])

  return (
    <h1 ref={ref} className="text-[32px] leading-[38px] font-bold text-[#1F2937]">
      {children}
    </h1>
  )
}
