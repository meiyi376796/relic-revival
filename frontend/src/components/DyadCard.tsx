import { Link } from 'react-router-dom'
import Seal from './Seal'
import Chip from './Chip'

type Dyad = {
  id: string
  name: string
  era?: string | null
  category?: string | null
}

type DyadCardProps = {
  /** 非遗一侧 */
  heritage: Dyad
  /** 文物一侧 */
  artifact?: Dyad | null
  /** 本文物详情的回链（文物侧无时显示「暂无关联」） */
  heritageHref: string
  artifactHref?: string
}

/**
 * 标志性组件：把「非遗 ⇄ 文物」这对偶关系画成一条虚线「共生线」，
 * 中央钤朱砂「共生」印。点击两侧各自进入详情——这是本项目核心叙事。
 */
export default function DyadCard({
  heritage,
  artifact,
  heritageHref,
  artifactHref,
}: DyadCardProps) {
  const side =
    'block border border-ink/25 bg-surface p-5 transition-colors hover:border-ink hover:bg-paper'
  const label = 'font-mono text-[11px] tracking-[0.3em] text-stone'

  return (
    <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-[1fr_88px_1fr] sm:gap-0">
      <Link to={heritageHref} className={side}>
        <span className={label}>非遗 · 技艺</span>
        <div className="mt-3 font-serif text-xl font-black leading-snug tracking-tight">
          {heritage.name}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {heritage.era && <Chip label={heritage.era} />}
          {heritage.category && <Chip label={heritage.category} />}
        </div>
      </Link>

      {/* 共生线 + 共生印 */}
      <div className="relative flex items-center justify-center py-3 sm:py-0">
        <span
          className="absolute left-0 right-0 top-1/2 hidden border-t border-dashed border-ink/40 sm:block"
          aria-hidden
        />
        <span
          className="absolute bottom-0 left-1/2 top-0 border-l border-dashed border-ink/40 sm:hidden"
          aria-hidden
        />
        <Seal text="共生" size={52} tone="cinnabar" className="relative" />
      </div>

      {artifact ? (
        <Link to={artifactHref ?? '#'} className={side}>
          <span className={label}>物 · 器物</span>
          <div className="mt-3 font-serif text-xl font-black leading-snug tracking-tight">
            {artifact.name}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {artifact.era && <Chip label={artifact.era} />}
            {artifact.category && <Chip label={artifact.category} />}
          </div>
        </Link>
      ) : (
        <div className="flex items-center justify-center border border-dashed border-stone/50 p-5 text-center font-kai text-sm text-stone">
          暂无关联文物，欢迎补充
        </div>
      )}
    </div>
  )
}
