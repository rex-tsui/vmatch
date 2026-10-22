import { Settings } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageTitleContext } from './pageTitleContext.js'
import { usePageTitle } from './usePageTitle.js'

export function PageTitleProvider({ children }) {
  const [title, setTitle] = useState('')
  const [pinned, setPinned] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)
  const [settingsHref, setSettingsHref] = useState('')
  const value = useMemo(
    () => ({
      title,
      pinned,
      headerHeight,
      settingsHref,
      setTitle,
      setPinned,
      setHeaderHeight,
      setSettingsHref,
    }),
    [title, pinned, headerHeight, settingsHref],
  )
  return <PageTitleContext.Provider value={value}>{children}</PageTitleContext.Provider>
}

export function SettingsLink({ to, duplicate = false }) {
  return (
    <Link
      to={to}
      aria-label={duplicate ? undefined : 'Account settings'}
      aria-hidden={duplicate || undefined}
      tabIndex={duplicate ? -1 : undefined}
      className="flex size-6 shrink-0 items-center justify-center"
    >
      <Settings size={24} strokeWidth={1.75} className="text-[#1F2937]" />
    </Link>
  )
}

export function PageTitle({ children, settingsHref = '' }) {
  const ref = useRef(null)
  const pageTitle = usePageTitle()
  const setTitle = pageTitle?.setTitle
  const setPinned = pageTitle?.setPinned
  const setSettingsHref = pageTitle?.setSettingsHref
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
    if (!setSettingsHref) return undefined
    setSettingsHref(settingsHref)
    return () => setSettingsHref('')
  }, [settingsHref, setSettingsHref])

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

  const title = (
    <h1 ref={ref} className="min-w-0 text-[32px] leading-[38px] font-bold text-[#1F2937]">
      {children}
    </h1>
  )

  if (!settingsHref) return title

  return (
    <div className="flex items-center justify-between gap-3">
      {title}
      <SettingsLink to={settingsHref} />
    </div>
  )
}
