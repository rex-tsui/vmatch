import heartHandshake from '../assets/heart-handshake.svg'

export function AppHeader({ trailing }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between bg-white px-6 py-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <span className="flex size-[30px] items-center justify-center rounded-lg bg-[#0F766E]">
          <img src={heartHandshake} alt="" width="20" height="20" />
        </span>
        <span className="text-[20px] font-bold text-[#1F2937]">Vmatch</span>
      </div>
      {trailing}
    </header>
  )
}

export function CommunityLabel() {
  return <p className="text-[11px] text-[#6B7280]">GOOD, TOGETHER.</p>
}

export function RoleTag({ children }) {
  return (
    <span className="rounded-full bg-[#F0FDFA] px-3 py-0.5 text-xs leading-5 text-[#115E59]">
      {children}
    </span>
  )
}
