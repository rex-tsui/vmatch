import { useId } from 'react'

const inputClass =
  'w-full min-w-0 rounded-lg border border-[#D1D5DB] bg-white px-4 text-base leading-[22px] text-[#374151] outline-none placeholder:text-[#9CA3AF] focus:border-[#0F766E]'

export function TextField({ label, compact = false, 'data-testid': dataTestId, ...props }) {
  const id = useId()
  const paddingClass = compact ? 'py-2.5' : 'py-3.5'
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-semibold leading-[18px] text-[#374151]">
        {label}
      </label>
      <input id={id} data-testid={dataTestId} className={`${inputClass} ${paddingClass}`} {...props} />
    </div>
  )
}

export function MultiSelectField({ label, options, value, onChange }) {
  const groupId = useId()
  const selected = new Set((value ?? []).map((id) => Number(id)))

  function toggle(id) {
    const next = new Set(selected)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    onChange([...next])
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <span id={groupId} className="text-[15px] font-semibold leading-[18px] text-[#374151]">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={groupId}
        className="flex max-h-40 flex-col gap-2 overflow-y-auto rounded-lg border border-[#D1D5DB] bg-white px-4 py-3"
      >
        {options.map((option) => (
          <label key={option.id} className="flex items-center gap-2 text-base leading-[22px] text-[#374151]">
            <input
              type="checkbox"
              className="size-4 accent-[#0F766E]"
              checked={selected.has(option.id)}
              onChange={() => toggle(option.id)}
            />
            {option.name}
          </label>
        ))}
      </div>
    </div>
  )
}

export function TextArea({ label, rows = 4, ...props }) {
  const id = useId()
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-semibold leading-[18px] text-[#374151]">
        {label}
      </label>
      <textarea id={id} rows={rows} className={`${inputClass} resize-none`} {...props} />
    </div>
  )
}

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-3.5 text-base leading-[22px] font-semibold text-white disabled:opacity-60 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex w-full items-center justify-center rounded-lg border border-[#D1D5DB] bg-white px-4 py-3.5 text-base leading-[22px] text-[#1F2937] ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
