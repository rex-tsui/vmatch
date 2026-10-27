import { HeartHandshake } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { FilterButton, ScheduleButton, SettingsLink } from './PageTitle.jsx'
import { usePageTitle } from './usePageTitle.js'

const headerFadeClass =
  'transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
}

function HeaderTitle({ title, visible }) {
  const [held, setHeld] = useState({ title: '', visible: false })

  if (visible && title && (!held.visible || held.title !== title)) {
    setHeld({ title, visible: true })
  } else if (!visible && held.visible) {
    setHeld({ title: prefersReducedMotion() ? '' : held.title, visible: false })
  }

  if (!held.title) return null

  return (
    <span
      data-header-title=""
      aria-hidden="true"
      className={`header-fade min-w-0 truncate text-[20px] leading-6 font-bold text-[#1F2937] starting:opacity-0 ${headerFadeClass} ${held.visible ? 'opacity-100' : 'opacity-0'}`}
      onTransitionEnd={(event) => {
        if (event.target !== event.currentTarget || event.propertyName !== 'opacity' || held.visible) return
        setHeld({ title: '', visible: false })
      }}
    >
      {held.title}
    </span>
  )
}

function FadingEnd({ shown, marker = 'role', children }) {
  const [held, setHeld] = useState({ shown, present: shown, arrive: false })

  if (shown && !held.shown) {
    setHeld({ shown: true, present: true, arrive: true })
  } else if (!shown && held.shown) {
    setHeld({ shown: false, present: !prefersReducedMotion(), arrive: false })
  }

  if (!children || !held.present) return null

  const dataAttribute = { [`data-header-${marker}`]: '' }

  return (
    <span
      {...dataAttribute}
      className={`col-start-1 row-start-1 shrink-0 justify-self-end ${headerFadeClass} ${held.shown ? 'opacity-100' : 'opacity-0'} ${held.arrive ? 'starting:opacity-0' : ''}`}
      aria-hidden={held.shown ? undefined : true}
      onTransitionEnd={(event) => {
        if (event.target !== event.currentTarget || event.propertyName !== 'opacity' || held.shown) return
        setHeld({ shown: false, present: false, arrive: false })
      }}
    >
      {children}
    </span>
  )
}

export function AppHeader({ trailing, showBrand = false }) {
  const pageTitle = usePageTitle()
  const headerRef = useRef(null)
  const setHeaderHeight = pageTitle?.setHeaderHeight
  const pinnedTitle = pageTitle?.pinned ? pageTitle.title : ''
  const settingsHref = pageTitle?.settingsHref ?? ''
  const showFilter = Boolean(pageTitle?.filter) && !settingsHref
  const showSchedule = Boolean(pageTitle?.schedule) && !settingsHref && !pageTitle?.filter

  useLayoutEffect(() => {
    const el = headerRef.current
    if (!el || !setHeaderHeight) return undefined
    const update = () => setHeaderHeight(el.getBoundingClientRect().height)
    update()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [setHeaderHeight])

  return (
    <header ref={headerRef} className="sticky top-0 z-10 bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between gap-3 px-6 py-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-[#0F766E]">
            <HeartHandshake size={20} className="text-white" />
          </span>
          {showBrand ? <span className="text-[20px] font-bold text-[#1F2937]">Vmatch</span> : null}
          <HeaderTitle title={pinnedTitle} visible={Boolean(pinnedTitle)} />
        </div>
        <div className="grid shrink-0 justify-items-end">
          <FadingEnd shown={!pinnedTitle}>{trailing}</FadingEnd>
          {settingsHref ? (
            <FadingEnd shown={Boolean(pinnedTitle)} marker="settings">
              <SettingsLink to={settingsHref} duplicate />
            </FadingEnd>
          ) : null}
          {showFilter ? (
            <FadingEnd shown={Boolean(pinnedTitle)} marker="filter">
              <FilterButton duplicate />
            </FadingEnd>
          ) : null}
          {showSchedule ? (
            <FadingEnd shown={Boolean(pinnedTitle)} marker="schedule">
              <ScheduleButton duplicate />
            </FadingEnd>
          ) : null}
        </div>
      </div>
    </header>
  )
}

export function RoleTag({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] px-3 py-0.5 text-sm leading-5 text-[#115E59]">
      {children}
    </span>
  )
}

export function CountBadge({ children }) {
  return (
    <span className="rounded-full bg-[#F0FDFA] px-3 py-0.5 text-xs leading-5 text-[#115E59]">
      {children}
    </span>
  )
}
