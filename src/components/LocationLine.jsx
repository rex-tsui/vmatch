import { MapPin } from 'lucide-react'

export function LocationLine({ children, className = '' }) {
  return (
    <p className={`flex items-center gap-1 text-[#6B7280] ${className}`}>
      <MapPin size={16} className="shrink-0 text-[#0F766E]" />
      <span className="min-w-0">{children}</span>
    </p>
  )
}
