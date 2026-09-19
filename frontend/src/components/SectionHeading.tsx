import type { ReactNode } from 'react'

type SectionHeadingProps = { eyebrow?: string; title: string; note?: ReactNode; className?: string }

/**
 * 版块题识：卷次小字 + 衬线大题 + 楷体按语。
 * eyebrow 为题上小字（如「卷一 · 舆图」「缘起」），承担编目信息。
 */
export default function SectionHeading({ eyebrow, title, note, className = '' }: SectionHeadingProps) {
  return (
    <div className={className}>
      {eyebrow && (
        <span className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.3em] text-stone">
          <span className="inline-block h-px w-8 bg-stone/60" aria-hidden />
          {eyebrow}
        </span>
      )}
      <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">{title}</h2>
      {note && <p className="mt-3 max-w-2xl font-kai text-[15px] leading-7 text-stone">{note}</p>}
    </div>
  )
}
