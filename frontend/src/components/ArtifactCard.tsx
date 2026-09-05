import { Link } from 'react-router-dom'
import type { ArtifactOut } from '../lib/api'
import CoverImage from './CoverImage'
import Chip from './Chip'

/** 文物卡片：册页一格，hover 时图像由「拓片」褪回彩色 */
export default function ArtifactCard({ item }: { item: ArtifactOut }) {
  return (
    <Link
      to={`/artifact/${item.id}`}
      className="group block border border-ink/25 bg-surface p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:bg-paper hover:shadow-[0_8px_24px_-8px_rgba(36,34,27,0.28)]"
    >
      <CoverImage src={item.cover_image} title={item.name} />
      <h3 className="mt-3 font-serif text-lg font-black tracking-tight group-hover:underline group-hover:underline-offset-4">
        {item.name}
      </h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {item.era && <Chip label={item.era} />}
        {item.category && <Chip label={item.category} />}
      </div>
      {item.description && (
        <p className="line-clamp-2 mt-2 text-sm leading-relaxed text-ink/70">{item.description}</p>
      )}
      <div className="mt-3 border-t border-ink/15 pt-2 font-kai text-xs text-stone">
        现藏：{item.current_location || '待核验'}
      </div>
    </Link>
  )
}
