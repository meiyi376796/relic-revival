import { useState } from 'react'

type CoverImageProps = {
  /** 缩略图或封面 URL；为空或加载失败时渲染占位 */
  src?: string | null
  /** 图 / 词，取首字做占位 */
  title: string
  className?: string
}

/**
 * 封面图（4:3）。无图时以一格「装裱空册」占位：绫边双框、青石色首字、
 * 楷体按语——像册页中留待补贴的一帧，而非沉重的墨块。
 */
export default function CoverImage({ src, title, className = '' }: CoverImageProps) {
  const [failed, setFailed] = useState(false)
  const first = (title || '?').trim().slice(0, 1)
  const aspect = 'aspect-[4/3]'

  if (src && !failed) {
    return (
      <div className={`${aspect} overflow-hidden border border-ink/25 bg-surface ${className}`}>
        <img
          src={src}
          alt={title}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover grayscale-[45%] contrast-[1.03] transition-[filter] duration-500 group-hover:grayscale-0"
        />
      </div>
    )
  }

  return (
    <div className={`${aspect} border border-ink/25 bg-surface p-2 ${className}`}>
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 border border-stone/30">
        <span className="font-serif text-5xl font-black text-stone/70">{first}</span>
        <span className="font-kai text-xs tracking-[0.3em] text-stone">图像待补</span>
      </div>
    </div>
  )
}
