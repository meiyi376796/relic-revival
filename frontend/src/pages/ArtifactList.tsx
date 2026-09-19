import { useMemo, useState } from 'react'
import PageHeader from '../components/PageHeader'
import EntryCard from '../components/EntryCard'
import { Skeleton } from '../components/Skeleton'
import { ErrorState, EmptyState } from '../components/State'
import { api } from '../lib/api'
import { useFetch } from '../hooks/useApi'
import { useMeta } from '../hooks/useMeta'
import FilterSelect from '../components/FilterSelect'

const META = {
  title: '文物典藏',
  subtitle: '从器物出发，回溯其工艺与技艺来源；点击进入详情可查看关联非遗。',
}

export default function ArtifactList() {
  useMeta(META.title, META.subtitle)
  const { data, loading, error, refetch } = useFetch(() => api.artifacts(1, 100))
  const list = useMemo(() => data?.items ?? [], [data])

  const categories = useMemo(
    () => [...new Set(list.map((a) => a.category).filter(Boolean))] as string[],
    [list],
  )
  const eras = useMemo(
    () => [...new Set(list.map((a) => a.era).filter(Boolean))] as string[],
    [list],
  )

  const [category, setCategory] = useState('')
  const [era, setEra] = useState('')
  const [q, setQ] = useState('')

  const filtered = useMemo(() => {
    const kw = q.trim()
    return list.filter(
      (a) =>
        (!category || a.category === category) &&
        (!era || a.era === era) &&
        (!kw || a.name.includes(kw) || a.description?.includes(kw) || a.current_location?.includes(kw)),
    )
  }, [list, category, era, q])

  const hasFilter = category || era || q.trim()
  const clear = () => {
    setCategory('')
    setEra('')
    setQ('')
  }

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
      <PageHeader
        slip="文物典藏"
        title={META.title}
        subtitle={META.subtitle}
        meta={<span className="font-mono text-xs tracking-widest text-stone">共收录 {list.length} 件</span>}
      />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="在文物品类内检索"
          aria-label="在文物品类内检索"
          className="input font-mono sm:w-60"
        />
        <FilterSelect label="类别" value={category} onChange={setCategory} options={categories.map((c) => ({ value: c, label: c }))} />
        <FilterSelect label="时代" value={era} onChange={setEra} options={eras.map((e) => ({ value: e, label: e }))} />
        {hasFilter && (
          <button onClick={clear} className="font-mono text-xs text-cinnabar link-under">
            清空筛选
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8">
          <ErrorState message={error} onRetry={refetch} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={hasFilter ? '没有符合筛选的条目' : '典藏整理中'}
            desc={hasFilter ? '试试调整关键词或筛选条件。' : '首批文物内容录入后将在此展示。'}
            action={
              hasFilter ? (
                <button onClick={clear} className="btn btn-outline btn-sm">
                  清空筛选
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <p className="mt-6 font-mono text-xs tracking-widest text-stone">显示 {filtered.length} 件</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((a) => (
              <EntryCard key={a.id} to={`/artifact/${a.id}`} item={a} footer={`现藏：${a.current_location || '待核验'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
