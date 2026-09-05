import { useSearchParams, Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import SearchBar from '../components/SearchBar'
import CoverImage from '../components/CoverImage'
import Chip from '../components/Chip'
import { Skeleton } from '../components/Skeleton'
import { ErrorState, EmptyState } from '../components/State'
import { api, type HeritageOut, type ArtifactOut } from '../lib/api'
import { useFetch } from '../hooks/useApi'
import { useMeta } from '../hooks/useMeta'
import type { ReactNode } from 'react'

function highlight(text: string | null | undefined, kw: string): ReactNode {
  if (!text || !kw) return text ?? ''
  const lowered = text.toLowerCase()
  const lowKw = kw.toLowerCase()
  if (!lowered.includes(lowKw)) return text
  const nodes: ReactNode[] = []
  let i = 0
  let idx = lowered.indexOf(lowKw, i)
  let key = 0
  while (idx !== -1) {
    if (idx > i) nodes.push(text.slice(i, idx))
    nodes.push(
      <mark key={key++} className="zhu-mark px-0.5">
        {text.slice(idx, idx + kw.length)}
      </mark>,
    )
    i = idx + kw.length
    idx = lowered.indexOf(lowKw, i)
  }
  if (i < text.length) nodes.push(text.slice(i))
  return nodes
}

const SUGGESTIONS = ['演示', '宋代', '传统技艺']
const META = { subtitle: '按名称、时代、类别或内容检索，结果分非遗与文物两组呈现。' }

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const kw = q.trim()
  useMeta(kw ? `检索「${kw}」` : '检索', META.subtitle)
  const { data, loading, error, refetch } = useFetch(
    () => (kw ? api.search(kw) : Promise.resolve({ heritages: { items: [], total: 0 } as never, artifacts: { items: [], total: 0 } as never })),
    [kw],
  )
  const heritages = (data?.heritages?.items as HeritageOut[]) ?? []
  const artifacts = (data?.artifacts?.items as ArtifactOut[]) ?? []
  const empty = !loading && !error && heritages.length === 0 && artifacts.length === 0

  const noQuery = !kw

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
      <PageHeader slip="检索" title="检索非遗 · 文物" subtitle={META.subtitle} />

      <div className="mt-8">
        <SearchBar
          size="lg"
          initial={q}
          autoFocus
          onNavigate={(v) => setParams(v ? { q: v } : {})}
        />
        {noQuery && (
          <div className="mt-3 flex items-center gap-3 text-sm text-stone">
            <span className="font-mono text-xs tracking-widest text-stone">试试</span>
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => setParams({ q: s })} className="font-kai text-ink/70 underline-offset-4 transition-colors hover:text-cinnabar hover:underline">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-10 space-y-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
          </div>
        </div>
      ) : error ? (
        <div className="mt-10">
          <ErrorState message={error} onRetry={refetch} />
        </div>
      ) : noQuery ? (
        <div className="mt-12">
          <EmptyState title="输入关键词开始检索" desc="可检索非遗与文物的名称、时代、类别与介绍。" />
        </div>
      ) : empty ? (
        <div className="mt-12">
          <EmptyState
            title={`未找到与「${q}」相关的结果`}
            desc="换个关键词试试，或浏览名录页的完整收录。"
            action={
              <Link to="/heritage" className="btn btn-outline btn-sm">
                浏览非遗名录
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-10 space-y-14">
          <ResultGroup
            title="非遗技艺"
            count={heritages.length}
            emptyHint="没有匹配的非遗技艺"
          >
            {heritages.map((h) => (
              <Link key={h.id} to={`/heritage/${h.id}`} className="group flex gap-4 border border-ink/25 bg-surface p-3 transition-colors hover:border-ink hover:bg-paper">
                <CoverImage src={h.cover_image} title={h.name} className="w-28 shrink-0 overflow-hidden" />
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-black tracking-tight">{highlight(h.name, q)}</h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {h.era && <Chip label={h.era} />}
                    {h.category && <Chip label={h.category} />}
                  </div>
                  <p className="line-clamp-2 mt-2 text-sm leading-relaxed text-ink/70">
                    {highlight(h.description, q)}
                  </p>
                </div>
              </Link>
            ))}
          </ResultGroup>

          <ResultGroup title="文物" count={artifacts.length} emptyHint="没有匹配的文物">
            {artifacts.map((a) => (
              <Link key={a.id} to={`/artifact/${a.id}`} className="group flex gap-4 border border-ink/25 bg-surface p-3 transition-colors hover:border-ink hover:bg-paper">
                <CoverImage src={a.cover_image} title={a.name} className="w-28 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-black tracking-tight">{highlight(a.name, q)}</h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {a.era && <Chip label={a.era} />}
                    {a.category && <Chip label={a.category} />}
                  </div>
                  <p className="line-clamp-2 mt-2 text-sm leading-relaxed text-ink/70">
                    {highlight(a.description, q)}
                  </p>
                </div>
              </Link>
            ))}
          </ResultGroup>
        </div>
      )}
    </div>
  )
}

function ResultGroup({
  title,
  count,
  emptyHint,
  children,
}: {
  title: string
  count: number
  emptyHint: string
  children: ReactNode
}) {
  return (
    <section>
      <h2 className="flex items-baseline gap-3 border-b border-ink pb-2.5">
        <span className="font-serif text-xl font-black tracking-tight">{title}</span>
        <span className="font-mono text-xs tracking-widest text-stone">共 {count} 项</span>
      </h2>
      {count ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">{children}</div>
      ) : (
        <p className="mt-4 font-kai text-sm text-stone">{emptyHint}</p>
      )}
    </section>
  )
}
