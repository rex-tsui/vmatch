import { useLayoutEffect, useRef } from 'react'
import heartHandshake from '../assets/heart-handshake.svg'
import { usePageTitle } from './usePageTitle.js'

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
          {pinnedTitle ? (
            <span data-header-title="" aria-hidden="true" className="min-w-0 truncate text-[20px] leading-6 font-bold text-[#1F2937]">
              {pinnedTitle}
            </span>
          ) : null}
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
