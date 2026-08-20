import type { ReactNode } from 'react'

type PageHeaderProps = { slip: string; title: string; subtitle?: ReactNode; meta?: ReactNode }

/**
 * 页首：左侧一帧竖式题签（如古籍封面的题名纸条），
 * 右侧题名与解题，底部碑额双线收束。
 */
export default function PageHeader({ slip, title, subtitle, meta }: PageHeaderProps) {
  return (
    <div className="flex items-stretch gap-5 pb-7 rule-double-b">
      <div className="ti-slip hidden w-11 shrink-0 items-center justify-center py-4 text-sm font-bold sm:flex">
        {slip}
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[11px] tracking-[0.35em] text-stone">文物新生 · 共生志</p>
        <h1 className="mt-2 text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl font-kai text-[15px] leading-7 text-stone">{subtitle}</p>}
        {meta && <div className="mt-4 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
    </div>
  )
}
