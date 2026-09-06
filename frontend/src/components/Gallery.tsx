import { useEffect, useState } from 'react'

/** 图集：双框裱糊网格，点击看大图（点遮罩或 Esc 关闭）。 */
export default function Gallery({ urls, title }: { urls: string[]; title: string }) {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {urls.map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => setActive(u)}
            className="border border-ink/25 bg-surface p-2 transition-colors hover:border-ink"
          >
            <img src={u} alt={title} loading="lazy" className="aspect-[4/3] w-full border border-stone/30 object-cover" />
          </button>
        ))}
      </div>
      {active && (
        <div
          role="dialog"
          aria-label={`${title} 大图`}
          onClick={() => setActive(null)}
          className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-ink/80 p-6"
        >
          <img src={active} alt={title} className="max-h-full max-w-full border border-paper/40 object-contain" />
        </div>
      )}
    </>
  )
}
