import { useLayoutEffect, useRef, useState } from 'react'
import heartHandshake from '../assets/heart-handshake.svg'
import { usePageTitle } from './usePageTitle.js'

function HeaderTitle({ title, visible }) {
  const [held, setHeld] = useState({ title: '', visible: false })

  if (visible && title && (!held.visible || held.title !== title)) {
    setHeld({ title, visible: true })
  } else if (!visible && held.visible) {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    setHeld({ title: reduceMotion ? '' : held.title, visible: false })
  }

  if (!held.title) return null

  return (
    <span
      data-header-title=""
      aria-hidden="true"
      className={`min-w-0 truncate text-[20px] leading-6 font-bold text-[#1F2937] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] starting:opacity-0 motion-reduce:transition-none ${held.visible ? 'opacity-100' : 'opacity-0'}`}
      onTransitionEnd={(event) => {
        if (event.target !== event.currentTarget || event.propertyName !== 'opacity' || held.visible) return
        setHeld({ title: '', visible: false })
      }}
    >
      {held.title}
    </span>
  )
}

export function AppHeader({ trailing, showBrand = false }) {
  const pageTitle = usePageTitle()
  const headerRef = useRef(null)
  const setHeaderHeight = pageTitle?.setHeaderHeight
  const pinnedTitle = pageTitle?.pinned ? pageTitle.title : ''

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
            <img src={heartHandshake} alt="" width="20" height="20" />
          </span>
          {showBrand ? <span className="text-[20px] font-bold text-[#1F2937]">Vmatch</span> : null}
          <HeaderTitle title={pinnedTitle} visible={Boolean(pinnedTitle)} />
        </div>
        {trailing ? <div className="shrink-0">{trailing}</div> : null}
      </div>
    </header>
  )
}

export function RoleTag({ children }) {
  return (
    <span className="rounded-full bg-[#F0FDFA] px-3 py-0.5 text-sm leading-5 text-[#115E59]">
      {children}
    </span>
  )
}
