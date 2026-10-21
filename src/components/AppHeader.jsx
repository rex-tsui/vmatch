import heartHandshake from '../assets/heart-handshake.svg'

export function AppHeader({ trailing, showBrand = false }) {
  return (
    <header className="sticky top-0 z-10 bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2">
          <span className="flex size-[30px] items-center justify-center rounded-lg bg-[#0F766E]">
            <img src={heartHandshake} alt="" width="20" height="20" />
          </span>
          {showBrand ? <span className="text-[20px] font-bold text-[#1F2937]">Vmatch</span> : null}
        </div>
        {trailing}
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
