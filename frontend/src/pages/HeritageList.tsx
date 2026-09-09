import { useMemo, useState } from 'react'
import PageHeader from '../components/PageHeader'
import EntryCard from '../components/EntryCard'
import { Skeleton } from '../components/Skeleton'
import { ErrorState, EmptyState } from '../components/State'
import { api } from '../lib/api'
import { useFetch } from '../hooks/useApi'
import { useMeta } from '../hooks/useMeta'

type Options = { value: string; label: string }

const META = {
  title: '非遗名录',
  subtitle: '按地区、类别、时代查阅非遗技艺；点击进入详情可查看其关联文物。',
}

export default function HeritageList() {
  useMeta(META.title, META.subtitle)
  const { data, loading, error, refetch } = useFetch(() => api.heritages(1, 100))
  const list = useMemo(() => data?.items ?? [], [data])

  const regions = useMemo(() => {
    const set = new Map<string, string>()
    for (const h of list) if (h.region?.name) set.set(h.region.name, h.region.name)
    return [...set.values()].sort() as Options['value'][]
  }, [list])
  const categories = useMemo(
    () => [...new Set(list.map((h) => h.category).filter(Boolean))] as string[],
    [list],
  )
  const eras = useMemo(
    () => [...new Set(list.map((h) => h.era).filter(Boolean))] as string[],
    [list],
  )

  const [region, setRegion] = useState('')
  const [category, setCategory] = useState('')
  const [era, setEra] = useState('')

  const filtered = useMemo(
    () =>
      list.filter(
        (h) =>
          (!region || h.region?.name === region) &&
          (!category || h.category === category) &&
          (!era || h.era === era),
      ),
    [list, region, category, era],
  )

  const hasFilter = region || category || era
  const clear = () => {
    setRegion('')
    setCategory('')
    setEra('')
  }

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
      <PageHeader
        slip="非遗名录"
        title={META.title}
        subtitle={META.subtitle}
        meta={<span className="font-mono text-xs tracking-widest text-stone">共收录 {list.length} 项</span>}
      />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <FilterSelect label="地区" value={region} onChange={setRegion} options={regions.map((r) => ({ value: r, label: r }))} />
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
            title={hasFilter ? '没有符合筛选的条目' : '名录整理中'}
            desc={hasFilter ? '试试调整或清空筛选条件。' : '首批非遗内容录入后将在此展示。'}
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
          <p className="mt-6 font-mono text-xs tracking-widest text-stone">显示 {filtered.length} 项</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((h) => (
              <EntryCard key={h.id} to={`/heritage/${h.id}`} item={h} footer={h.region?.name || '地区待核验'} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: Options[]
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink/75">
      <span className="font-mono text-xs tracking-widest text-stone">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input select font-mono"
      >
        <option value="">全部</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export { FilterSelect }
