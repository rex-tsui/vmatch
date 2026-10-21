export function PhoneShell({ header, children, footer }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-[402px] min-w-0 flex-col overflow-hidden bg-[#F3F4F6]">
      {header}
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-none">{children}</main>
      {footer ? <div className="shrink-0">{footer}</div> : null}
    </div>
  )
}
