import type { ReactNode } from 'react'

/** 详情页小节：朱批式楷体眉批 + 衬线标题 + 墨线收束 */
export default function DetailSection({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="flex items-baseline gap-3 border-b border-ink pb-2.5">
        <span className="font-kai text-sm text-cinnabar">{eyebrow}</span>
        <span className="font-serif text-xl font-black tracking-tight">{title}</span>
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  )
}
