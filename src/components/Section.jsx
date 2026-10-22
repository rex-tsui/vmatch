export function SectionHeading({ children, className = '' }) {
  return (
    <h2 className={`text-base leading-[22px] font-semibold text-[#1F2937] ${className}`}>{children}</h2>
  )
}

export function Description({ children, className = '' }) {
  return <p className={`text-sm leading-[21px] text-[#6B7280] ${className}`}>{children}</p>
}
