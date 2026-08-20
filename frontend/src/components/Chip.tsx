import type { ReactNode } from 'react'

type ChipProps = { label: ReactNode; active?: boolean; onClick?: () => void; className?: string }

/** 题跋小签：标签 / 筛选用。选中态为墨色反白，而非色块。 */
export default function Chip({ label, active, onClick, className = '' }: ChipProps) {
  const style = active
    ? 'border-ink bg-ink text-paper'
    : onClick
      ? 'border-stone/60 text-ink/75 hover:border-ink hover:text-ink cursor-pointer'
      : 'border-stone/40 text-stone select-none'
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 font-mono text-[11px] tracking-wide transition-colors ${style} ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onClick()
        }
      }}
    >
      {label}
    </span>
  )
}
