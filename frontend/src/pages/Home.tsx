import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SectionHeading from '../components/SectionHeading'
import Chip from '../components/Chip'
import DyadCard from '../components/DyadCard'
import { Skeleton } from '../components/Skeleton'
import { ErrorState, EmptyState } from '../components/State'
import Seal from '../components/Seal'
import { api } from '../lib/api'
import { buildGroups } from '../lib/regions'
import { useFetch } from '../hooks/useApi'
import { useMeta } from '../hooks/useMeta'

// 地图仅首页使用且体积较大（ECharts），按需加载，避免拖慢首屏
const ChinaMap = lazy(() => import('../components/ChinaMap'))

const lgQuery = window.matchMedia('(min-width: 1024px)')

export default function Home() {
  useMeta()
  const { data, loading, error, refetch } = useFetch(() => api.heritages(1, 100))
  const heritages = useMemo(() => data?.items ?? [], [data])
  const groups = useMemo(() => buildGroups(heritages, true), [heritages])
  const [era, setEra] = useState<string | null>(null)
  const [category, setCategory] = useState<string | null>(null)
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  const [mobileMapOpen, setMobileMapOpen] = useState(false)
  // 移动端列表优先：展开舆图时才挂载地图
  const [mapMounted, setMapMounted] = useState(false)
  const [isLg, setIsLg] = useState(() => lgQuery.matches)
  useEffect(() => {
    const onChange = () => setIsLg(lgQuery.matches)
    lgQuery.addEventListener('change', onChange)
    return () => lgQuery.removeEventListener('change', onChange)
  }, [])

  const eras = useMemo(
    () => [...new Set(heritages.map((h) => h.era).filter(Boolean))] as string[],
    [heritages],
  )
  const categories = useMemo(
    () => [...new Set(heritages.map((h) => h.category).filter(Boolean))] as string[],
    [heritages],
  )
  const filtered = useMemo(
    () =>
      heritages.filter(
        (h) => (!era || h.era === era) && (!category || h.category === category),
      ),
    [heritages, era, category],
  )

  const featured = useMemo(
    () => [...heritages].sort((a, b) => a.sort - b.sort).slice(0, 4),
    [heritages],
  )

  const hasFilter = era || category
  const clearFilter = () => {
    setEra(null)
    setCategory(null)
  }

  return (
    <div>
      {/* ===== 卷首 · 反白拓片 ===== */}
      <section className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14">
        <div className="slab relative flex overflow-hidden">
          <div className="ti-slip mx-5 my-8 hidden w-11 shrink-0 items-center justify-center text-sm font-bold text-ink sm:flex">
            卷首题识
          </div>
          <div className="min-w-0 flex-1 px-6 py-12 sm:py-16 sm:pl-2 sm:pr-12">
            <p className="font-mono text-[11px] tracking-[0.4em] text-paper/50">器物与技艺的共生志</p>
            <h1 className="mt-6 text-5xl font-black leading-tight tracking-tight text-paper sm:text-7xl">
              文物新生
            </h1>
            <p className="mt-6 max-w-xl font-kai text-base leading-8 text-paper/75">
              拓其所见，传其所艺。以器物为入口，沿地图寻找仍在生长的技艺——
              点开朱砂印记，阅读非遗与文物彼此照见的共生故事。
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a href="#yutu" className="btn btn-paper btn-lg">
                展卷 · 进入舆图
              </a>
              <Link
                to="/about"
                className="font-kai text-sm text-paper/60 underline-offset-4 transition-colors hover:text-paper hover:underline"
              >
                何以共生 →
              </Link>
            </div>
          </div>
          <Seal text="共生" size={64} tone="cinnabar" className="animate-stamp absolute bottom-8 right-8 hidden sm:block" />
        </div>
      </section>

      {/* ===== 卷一 · 舆图 ===== */}
      <section id="yutu" className="mx-auto max-w-screen-2xl scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20 lg:px-10">
        <SectionHeading
          eyebrow="卷一 · 舆图"
          title="从地理进入记忆"
          note="地图上的每个朱砂印记，都是一页正在续写的地方志。"
        />

        {/* 筛选 chips */}
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs tracking-widest text-stone">时代</span>
            <div className="flex flex-wrap gap-1.5">
              {eras.map((e) => (
                <Chip key={e} label={e} active={era === e} onClick={() => setEra(era === e ? null : e)} />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs tracking-widest text-stone">类别</span>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <Chip key={c} label={c} active={category === c} onClick={() => setCategory(category === c ? null : c)} />
              ))}
            </div>
          </div>
          {hasFilter && (
            <button onClick={clearFilter} className="font-mono text-xs text-cinnabar link-under">
              清空筛选
            </button>
          )}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
          {/* 地图（移动端列表优先、可展开） */}
          <div className="order-2 lg:order-1">
            <button
              className="mb-3 w-full border border-ink/25 bg-surface px-3 py-2 text-left font-mono text-xs tracking-widest text-ink/70 lg:hidden"
              onClick={() => {
                setMobileMapOpen((v) => !v)
                setMapMounted(true)
              }}
            >
              {mobileMapOpen ? '收起舆图 ▲' : '展开舆图 ▼'}
            </button>
            <div className={`border border-ink bg-surface p-2 ${mobileMapOpen ? 'block' : 'hidden'} lg:block`}>
              {loading ? (
                <Skeleton className="h-[520px] w-full" />
              ) : error ? (
                <ErrorState message={error} onRetry={refetch} />
              ) : filtered.length === 0 ? (
                <EmptyState
                  title="暂无符合筛选的收录"
                  desc={hasFilter ? '尝试清空筛选项。' : '首批内容整理中将陆续上线。'}
                  action={
                    hasFilter ? (
                      <button onClick={clearFilter} className="btn btn-outline btn-sm">
                        清空筛选
                      </button>
                    ) : undefined
                  }
                />
              ) : isLg || mapMounted ? (
                <Suspense fallback={<Skeleton className="h-[520px] w-full" />}>
                  <ChinaMap
                    heritages={filtered}
                    selectedRegionId={selectedRegionId}
                    onSelectRegion={(g) => setSelectedRegionId(g?.region.id ?? null)}
                  />
                </Suspense>
              ) : null}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-stone">
              地图为开发演示底图，上线前将替换为带审图号标准底图；点位坐标为演示数据。
            </p>
          </div>

          {/* 侧栏：地区目录联动 */}
          <aside className="order-1 lg:order-2">
            <h3 className="flex items-baseline justify-between border-b border-ink pb-2.5">
              <span className="font-serif text-lg font-black">地区目录</span>
              <span className="font-mono text-[11px] tracking-widest text-stone">{groups.length} 地</span>
            </h3>
            {groups.length === 0 ? (
              <p className="mt-4 font-kai text-sm text-stone">暂无可显示的地区。</p>
            ) : (
              <ul className="divide-y divide-ink/10">
                {groups.map((g, i) => {
                  const active = g.region.id === selectedRegionId
                  return (
                    <li key={g.region.id}>
                      <button
                        onClick={() => setSelectedRegionId(active ? null : g.region.id)}
                        className={`flex w-full items-baseline gap-3 py-2.5 text-left transition-colors ${
                          active ? 'text-cinnabar' : 'hover:text-cinnabar'
                        }`}
                      >
                        <span className="font-mono text-[11px] text-stone">{String(i + 1).padStart(2, '0')}</span>
                        <span className="flex-1 font-serif text-[15px] font-bold tracking-tight">
                          {g.region.name || '未命名'}
                        </span>
                        <span className="font-mono text-xs text-stone">{g.heritages.length} 项</span>
                      </button>
                      {active && (
                        <ul className="mb-3 space-y-1.5 border-l border-cinnabar/50 pl-4">
                          {g.heritages.map((h) => (
                            <li key={h.id}>
                              <Link to={`/heritage/${h.id}`} className="text-sm text-ink/80 transition-colors hover:text-cinnabar">
                                {h.name}
                                <span className="text-xs text-stone"> · {h.era || '待核验'}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
            <p className="mt-3 font-kai text-xs leading-6 text-stone">
              点击条目，舆图将高亮对应省份；点击朱砂印记亦可联动此目录。
            </p>
          </aside>
        </div>
      </section>

      {/* ===== 卷二 · 物技共生 ===== */}
      <section className="mt-20 border-y border-ink/20 bg-surface">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-16 sm:py-20">
          <SectionHeading
            eyebrow="卷二 · 共生"
            title="物 · 技 共生"
            note="每一条非遗，都有一件器物可以印证；每一件文物背后，都有一段活态技艺。虚线所连、朱印所钤，即共生之处。"
          />
          {loading ? (
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              <Skeleton className="h-36" />
              <Skeleton className="h-36" />
            </div>
          ) : featured.length === 0 ? (
            <p className="mt-10 font-kai text-sm text-stone">精选内容整理中。</p>
          ) : (
            <div className="mt-10 grid gap-10 sm:grid-cols-2">
              {featured.map((h) => (
                <DyadCard
                  key={h.id}
                  heritage={{ id: h.id, name: h.name, era: h.era, category: h.category }}
                  artifact={
                    h.artifacts?.[0]
                      ? { id: h.artifacts[0].id, name: h.artifacts[0].name, era: h.artifacts[0].era, category: h.artifacts[0].category }
                      : null
                  }
                  heritageHref={`/heritage/${h.id}`}
                  artifactHref={h.artifacts?.[0] ? `/artifact/${h.artifacts[0].id}` : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===== 卷三 · 缘起 ===== */}
      <section className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-16 sm:py-20">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <SectionHeading eyebrow="卷三 · 缘起" title="为什么要讲「共生」" />
            <p className="mt-5 max-w-prose text-[15px] leading-8 text-ink/75">
              文物不是摆在展柜里沉默的物件，非遗也不只是遥远的一项手艺。
              一尊青瓷，凝结着窑火的技艺；一门织造，延续着千年织机的形制。
              我们把「文物——非遗技艺的历史根源」与「非遗——文物工艺的活态传承」
              这对关系并置呈现，让一次浏览，同时看见两者。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/search" className="btn btn-primary">
                进入检索
              </Link>
              <Link to="/feedback" className="btn btn-outline">
                提交反馈
              </Link>
              <Link to="/about" className="btn btn-outline">
                了解项目
              </Link>
            </div>
          </div>
          <div className="flex items-center justify-center gap-8 text-center sm:gap-10">
            {[
              { t: '根源', d: '文物是技艺的' },
              { t: '续脉', d: '非遗是工艺的活态' },
              { t: '共见', d: '一一相应，互为注脚' },
            ].map((x, i) => (
              <div key={x.t} className="flex flex-col items-center gap-3">
                <Seal text={x.t} size={60} tone={i === 1 ? 'cinnabar' : 'ink'} />
                <span className="font-kai text-xs leading-relaxed text-stone">{x.d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
