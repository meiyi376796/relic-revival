import { useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Chip from '../components/Chip'
import CoverImage from '../components/CoverImage'
import DyadCard from '../components/DyadCard'
import HeritageCard from '../components/HeritageCard'
import Gallery from '../components/Gallery'
import { Skeleton } from '../components/Skeleton'
import { ErrorState, EmptyState } from '../components/State'
import Seal from '../components/Seal'
import { api } from '../lib/api'
import { useFetch } from '../hooks/useApi'
import { summarize, useMeta } from '../hooks/useMeta'
import DetailSection from '../components/DetailSection'

export default function HeritageDetail() {
  const { id = '' } = useParams()
  const { data: item, loading, error, refetch } = useFetch(() => api.heritage(id), [id])
  useMeta(item?.name, item?.description ? summarize(item.description) : null)
  const { data: all } = useFetch(() => api.heritages(1, 100), [])
  const related = useMemo(() => {
    if (!item || !all) return []
    return all.items
      .filter((h) => h.id !== item.id)
      .map((h) => ({
        h,
        score:
          (h.region?.id && h.region.id === item.region?.id ? 2 : 0) +
          (h.category && h.category === item.category ? 1 : 0) +
          (h.era && h.era === item.era ? 1 : 0),
      }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((r) => r.h)
  }, [item, all])

  if (loading) {
    return (
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="mt-6 h-96 w-full" />
      </div>
    )
  }
  if (error || !item) {
    return (
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
        <ErrorState message={error || '未找到该非遗项目'} onRetry={refetch} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
      <PageHeader
        slip="非遗"
        title={item.name}
        meta={
          <>
            {item.era && <Chip label={item.era} />}
            {item.category && <Chip label={item.category} />}
            {item.region?.name && (
              <Link to="/" className="inline-flex items-center gap-1 border border-stone/50 px-2.5 py-0.5 font-mono text-xs text-ink/75 transition-colors hover:border-cinnabar hover:text-cinnabar">
                <span aria-hidden>◎</span> {item.region.name}
              </Link>
            )}
          </>
        }
      />

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
        <main className="min-w-0">
          {item.description && (
            <DetailSection eyebrow="概览" title="基本介绍">
              <p className="border border-ink/20 bg-surface p-6 text-[15px] leading-8 text-ink/80">{item.description}</p>
            </DetailSection>
          )}

          {item.media.length > 0 && (
            <DetailSection eyebrow="影像" title="图集">
              <Gallery urls={item.media.map((m) => m.url)} title={item.name} />
            </DetailSection>
          )}

          {item.contemporary && (
            <DetailSection eyebrow="续脉" title="当代发展">
              <p className="leading-8 text-ink/75">{item.contemporary}</p>
            </DetailSection>
          )}

          <DetailSection eyebrow="关联" title="关联文物">
            {item.artifacts.length ? (
              <div className="space-y-8">
                {item.artifacts.map((a) => (
                  <DyadCard
                    key={a.id}
                    heritage={{ id: item.id, name: item.name, era: item.era, category: item.category }}
                    artifact={{ id: a.id, name: a.name, era: a.era, category: a.category }}
                    heritageHref={`/heritage/${item.id}`}
                    artifactHref={`/artifact/${a.id}`}
                  />
                ))}
              </div>
            ) : (
              <EmptyState title="暂无关联文物" desc="该非遗项目的关联文物整理中，欢迎通过反馈补充。" />
            )}
          </DetailSection>
        </main>

        <aside className="space-y-10">
          <CoverImage src={item.cover_image} title={item.name} className="max-w-xs lg:w-full" />
          <div>
            <h3 className="flex items-center gap-2.5 border-b border-ink pb-2.5">
              <Seal text="人" size={22} tone="ink" />
              <span className="font-serif text-base font-black">典型传承人</span>
            </h3>
            {item.inheritors.length ? (
              <ul className="divide-y divide-ink/10">
                {item.inheritors.map((p) => (
                  <li key={p.id} className="py-3">
                    <div className="font-serif font-bold">{p.name}</div>
                    {p.bio && <p className="mt-1 text-sm leading-6 text-ink/70">{p.bio}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 font-kai text-sm text-stone">传承人信息整理中。</p>
            )}
          </div>

          <div className="border-t border-ink/20 pt-4 text-xs leading-6 text-stone">
            <div className="font-mono tracking-[0.3em] text-ink/70">资料来源</div>
            <p className="mt-2 font-kai">当前为开发演示数据，正式内容由内容团队录入并核验；来源与授权信息将随正式内容补充。</p>
          </div>

          <Link
            to={`/feedback?target=${encodeURIComponent(item.name)}&type=heritage`}
            className="btn btn-cinnabar w-full"
          >
            发现错误？提交纠错
          </Link>
        </aside>
      </div>

      {related.length > 0 && (
        <DetailSection eyebrow="延伸" title="相关推荐">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((h) => (
              <HeritageCard key={h.id} item={h} />
            ))}
          </div>
        </DetailSection>
      )}
    </div>
  )
}
