import type { ReactNode } from 'react'
import Seal from './Seal'

export function EmptyState({
  title = '此处暂无收录',
  desc,
  action,
  borderClassName = 'border-ink/25',
}: {
  title?: string
  desc?: ReactNode
  action?: ReactNode
  /** 描边类：后台墨底下由调用方传 border-[var(--adm-line)] */
  borderClassName?: string
}) {
  return (
    <div className={`mx-auto flex max-w-md flex-col items-center gap-4 border bg-surface px-6 py-12 text-center ${borderClassName}`}>
      <Seal text="待续" size={52} tone="paper" />
      <div>
        <p className="font-serif text-lg font-black">{title}</p>
        {desc && <p className="mt-2 font-kai text-sm leading-relaxed text-stone">{desc}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="slab mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
      <p className="font-kai text-xs tracking-[0.3em] text-paper/50">传拓中断</p>
      <p className="font-serif text-lg font-black text-paper">加载失败</p>
      <p className="text-sm leading-relaxed text-paper/70">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-paper btn-sm mt-2">
          重试
        </button>
      )}
    </div>
  )
}
