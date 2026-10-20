export function PhoneShell({ header, children, footer }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[402px] min-w-0 flex-col bg-[#F3F4F6]">
      {header}
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      {footer ? <div className="sticky bottom-0 z-10">{footer}</div> : null}
    </div>
  )
}
