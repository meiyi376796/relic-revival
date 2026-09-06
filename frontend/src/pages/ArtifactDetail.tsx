import { useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Chip from '../components/Chip'
import CoverImage from '../components/CoverImage'
import DyadCard from '../components/DyadCard'
import ArtifactCard from '../components/ArtifactCard'
import Gallery from '../components/Gallery'
import { Skeleton } from '../components/Skeleton'
import { ErrorState, EmptyState } from '../components/State'
import { api } from '../lib/api'
import { useFetch } from '../hooks/useApi'
import { summarize, useMeta } from '../hooks/useMeta'
import DetailSection from '../components/DetailSection'

export default function ArtifactDetail() {
  const { id = '' } = useParams()
  const { data: item, loading, error, refetch } = useFetch(() => api.artifact(id), [id])
  useMeta(item?.name, item?.description ? summarize(item.description) : null)
  const { data: all } = useFetch(() => api.artifacts(1, 100), [])
  const related = useMemo(() => {
    if (!item || !all) return []
    return all.items
      .filter((a) => a.id !== item.id)
      .map((a) => ({
        a,
        score: (a.category && a.category === item.category ? 1 : 0) + (a.era && a.era === item.era ? 1 : 0),
      }))
      .filter((r) => r.score > 0)
      .sort((x, y) => y.score - x.score)
      .slice(0, 3)
      .map((r) => r.a)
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
        <ErrorState message={error || '未找到该文物'} onRetry={refetch} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
      <PageHeader
        slip="文物"
        title={item.name}
        meta={
          <>
            {item.era && <Chip label={item.era} />}
            {item.category && <Chip label={item.category} />}
          </>
        }
      />

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
        <main className="min-w-0">
          {(item.description || item.story) && (
            <DetailSection eyebrow="源流" title="基本介绍">
              <p className="border border-ink/20 bg-surface p-6 text-[15px] leading-8 text-ink/80">
                {item.description || '介绍整理中。'}
              </p>
            </DetailSection>
          )}

          {item.media.length > 0 && (
            <DetailSection eyebrow="影像" title="图集">
              <Gallery urls={item.media.map((m) => m.url)} title={item.name} />
            </DetailSection>
          )}

          {item.story && (
            <DetailSection eyebrow="逸事" title="历史故事">
              <blockquote className="border-l-2 border-cinnabar bg-surface px-6 py-5 font-kai text-[15px] leading-8 text-ink/80">
                {item.story}
              </blockquote>
            </DetailSection>
          )}

          <DetailSection eyebrow="关联" title="关联非遗">
            {item.heritages.length ? (
              <div className="space-y-8">
                {item.heritages.map((h) => (
                  <DyadCard
                    key={h.id}
                    heritage={{ id: h.id, name: h.name, era: h.era, category: h.category }}
                    artifact={{ id: item.id, name: item.name, era: item.era, category: item.category }}
                    heritageHref={`/heritage/${h.id}`}
                    artifactHref={`/artifact/${item.id}`}
                  />
                ))}
              </div>
            ) : (
              <EmptyState title="暂无关联非遗" desc="这件器物的技艺来源整理中，欢迎通过反馈补充。" />
            )}
          </DetailSection>
        </main>

        <aside className="space-y-10">
          <CoverImage src={item.cover_image} title={item.name} className="max-w-xs lg:w-full" />
          <dl className="space-y-4 border-t border-ink pt-4 text-sm">
            <div className="flex gap-3">
              <dt className="shrink-0 font-mono text-xs leading-6 tracking-widest text-stone">出土地</dt>
              <dd className="text-ink/85">{item.unearthed_from || '待核验'}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="shrink-0 font-mono text-xs leading-6 tracking-widest text-stone">现藏</dt>
              <dd className="text-ink/85">{item.current_location || '待核验'}</dd>
            </div>
          </dl>

          <div className="border-t border-ink/20 pt-4 text-xs leading-6 text-stone">
            <div className="font-mono tracking-[0.3em] text-ink/70">资料来源</div>
            <p className="mt-2 font-kai">当前为开发演示数据，正式内容由内容团队录入并核验；来源与授权信息将随正式内容补充。</p>
          </div>

          <Link
            to={`/feedback?target=${encodeURIComponent(item.name)}&type=artifact`}
            className="btn btn-cinnabar w-full"
          >
            发现错误？提交纠错
          </Link>
        </aside>
      </div>

      {related.length > 0 && (
        <DetailSection eyebrow="延伸" title="相关推荐">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <ArtifactCard key={a.id} item={a} />
            ))}
          </div>
        </DetailSection>
      )}
    </div>
  )
}
