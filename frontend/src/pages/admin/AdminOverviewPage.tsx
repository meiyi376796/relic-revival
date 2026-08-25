import { Link } from 'react-router-dom'
import { fetchAdminStats, type AdminStats } from '../../lib/api'
import { useFetch } from '../../hooks/useApi'
import { ErrorState } from '../../components/State'
import { Skeleton } from '../../components/Skeleton'

type StatCard = {
  key: keyof AdminStats
  /** 眉题英文，与标签组成编目签条 */
  en: string
  label: string
  to: string
  /** 朱砂强调：待办类指标，>0 时卡片描边带朱砂 tint、数字转朱砂 */
  accent?: boolean
}

const CARDS: StatCard[] = [
  { key: 'pendingFeedback', en: 'FEEDBACK', label: '待处理反馈', to: '/admin/feedback', accent: true },
  { key: 'heritages', en: 'HERITAGE', label: '非遗', to: '/admin/heritages' },
  { key: 'artifacts', en: 'ARTIFACT', label: '文物', to: '/admin/artifacts' },
  { key: 'inheritors', en: 'INHERITOR', label: '传承人', to: '/admin/inheritors' },
  { key: 'regions', en: 'REGION', label: '地区', to: '/admin/regions' },
]

/** 后台总览：五类内容的编目统计，点击卡片进入对应管理页。 */
export default function AdminOverviewPage() {
  const { data, loading, error, refetch } = useFetch(() => fetchAdminStats(), [])

  const today = new Date()
  const dateStr = `${today.getFullYear()} 年 ${today.getMonth() + 1} 月 ${today.getDate()} 日`
  // 楷体按语：有待办时提醒先处置反馈
  const note =
    data && data.pendingFeedback > 0
      ? `有 ${data.pendingFeedback} 条反馈静待批复，宜先处置。`
      : '诸事清朗，册页常新。'

  return (
    <div>
      <div className="border-b border-[var(--adm-line-strong)] pb-5">
        <p className="font-mono text-[10px] tracking-[0.35em] text-[var(--adm-dim)]">
          OVERVIEW <span className="text-[var(--adm-cinnabar)]">/</span> 总览
        </p>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif text-3xl font-black tracking-tight">内容总览</h1>
          <p className="font-mono text-xs text-[var(--adm-dim)]">{dateStr}</p>
        </div>
        <p className="adm-kai-note mt-2 font-kai text-sm">{note}</p>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : error || !data ? (
        <div className="mt-8">
          <ErrorState message={error ?? '加载失败，请稍后重试'} onRetry={refetch} />
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {CARDS.map((c) => {
            const value = data[c.key]
            const alert = Boolean(c.accent && value > 0)
            return (
              <Link
                key={c.key}
                to={c.to}
                className={`group relative border px-5 py-4 transition-colors ${
                  alert
                    ? 'adm-card-accent adm-panel'
                    : 'adm-panel border-[var(--adm-line-strong)] hover:border-[rgb(238_235_224/0.45)]'
                }`}
              >
                {alert && (
                  <span aria-hidden className="absolute left-0 top-0 h-2 w-2 bg-[var(--adm-cinnabar)]" />
                )}
                <p className="font-mono text-[10px] tracking-[0.25em] text-[var(--adm-dim)]">
                  {c.en} <span className="text-[var(--adm-cinnabar)]">/</span> {c.label}
                </p>
                <p
                  className={`mt-4 font-mono text-4xl font-black leading-none tracking-tight tabular-nums ${
                    alert ? 'text-[var(--adm-cinnabar)]' : 'text-[var(--adm-text)]'
                  }`}
                >
                  {value}
                </p>
                <p className="mt-2 font-mono text-[11px] tracking-widest text-[var(--adm-dim)] transition-colors group-hover:text-[var(--adm-cinnabar)]">
                  进入管理 →
                </p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
