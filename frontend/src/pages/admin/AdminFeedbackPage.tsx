import { useState } from 'react'
import { adminApi, getAdminRole, type FeedbackOut, type FeedbackStatus } from '../../lib/api'
import { useFetch } from '../../hooks/useApi'
import { EmptyState, ErrorState } from '../../components/State'
import { Skeleton } from '../../components/Skeleton'
import StatusBadge from '../../components/admin/Badge'
import { useNotice } from '../../hooks/useNotice'

const PAGE_SIZE = 20

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'pending', label: '待处理' },
  { value: 'adopted', label: '已采纳' },
  { value: 'replied', label: '已回复' },
  { value: 'ignored', label: '已忽略' },
]

const STATUS_LABEL: Record<string, string> = {
  pending: '待处理',
  adopted: '已采纳',
  replied: '已回复',
  ignored: '已忽略',
}

const TARGET_TYPE_LABEL: Record<string, string> = {
  heritage: '非遗',
  artifact: '文物',
}

function targetLabel(t: string | null | undefined): string {
  return t ? (TARGET_TYPE_LABEL[t] ?? t) : '—'
}

/** 行内可流转到的目标状态（不含当前状态）。 */
const TRANSITIONS: FeedbackStatus[] = ['adopted', 'replied', 'ignored']

/** 时间统一为 YYYY-MM-DD HH:mm，等宽字体排布便于扫读。 */
function fmtTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 落定印的印文（一至两字，钤印约定）。 */
const VERDICT_CHAR: Record<string, string> = {
  adopted: '采纳',
  replied: '已复',
  ignored: '已略',
}

/**
 * 批朱落印：双层边款（外框 + 内框）仿 Seal 的印章结构。
 * 待批 = 未钤的印：朱砂虚线外框 + 实线细内框 + 朱砂楷体，-2° 手盖微旋；
 * 落定 = 实心朱砂印面 + 灯纸楷体 + 40% 灯纸内边款，+2° 转正；
 * animate 为 true 时播一次落印动画。
 */
function VerdictSeal({ status, animate }: { status: string; animate?: boolean }) {
  if (status === 'pending') {
    return (
      <span
        aria-label="待批"
        className="inline-flex h-9 w-9 rotate-[-2deg] border-[1.5px] border-dashed border-[var(--adm-cinnabar)] p-[2.5px]"
      >
        <span className="flex h-full w-full items-center justify-center border border-[var(--adm-cinnabar)] font-kai text-[10px] leading-none text-[var(--adm-cinnabar)]">
          待批
        </span>
      </span>
    )
  }
  return (
    <span
      aria-label={STATUS_LABEL[status] ?? status}
      className={`inline-flex h-9 w-9 rotate-[2deg] bg-[var(--adm-cinnabar)] p-[2.5px] ${animate ? 'animate-stamp' : ''}`}
    >
      <span className="flex h-full w-full items-center justify-center border border-[#F7EFE3]/40 font-kai text-[10px] font-bold leading-none text-[#F7EFE3]">
        {VERDICT_CHAR[status] ?? status}
      </span>
    </span>
  )
}

export default function AdminFeedbackPage() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading, error, refetch } = useFetch(
    () => adminApi.feedback(status, page, PAGE_SIZE),
    [status, page],
  )
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [detail, setDetail] = useState<FeedbackOut | null>(null)
  // 刚批复过的行：状态列的落定印播一次落印动画
  const [stampedIds, setStampedIds] = useState<ReadonlySet<string>>(new Set())
  const notice = useNotice()
  // 反馈流转仅审核角色；编辑只读
  const isReviewer = getAdminRole() === 'reviewer'

  const items = data?.items ?? []
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  const transition = async (item: FeedbackOut, target: FeedbackStatus) => {
    if (!window.confirm(`将这条反馈标记为「${STATUS_LABEL[target]}」？`)) return
    setBusyId(item.id)
    setActionError(null)
    try {
      await adminApi.updateFeedback(item.id, target)
      setDetail(null)
      setStampedIds((s) => new Set(s).add(item.id))
      notice.show(`已标记为「${STATUS_LABEL[target]}」。`)
      refetch()
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : '操作失败，请稍后重试')
    } finally {
      setBusyId(null)
    }
  }

  const actionButtons = (item: FeedbackOut) => (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <button
        className="font-mono text-[11px] tracking-widest text-[var(--adm-dim)] underline-offset-4 hover:text-[var(--adm-text)] hover:underline"
        onClick={() => setDetail(item)}
      >
        查看
      </button>
      {isReviewer &&
        TRANSITIONS.filter((s) => s !== item.status).map((s) => {
          // 待处理行的主动作是「已采纳」，用灯纸实心按钮与其余区分
          const primary = item.status === 'pending' && s === 'adopted'
          return (
            <button
              key={s}
              className={`adm-btn adm-btn-sm disabled:opacity-50 ${primary ? 'adm-btn-primary' : 'adm-btn-outline'}`}
              disabled={busyId === item.id}
              onClick={() => transition(item, s)}
            >
              {STATUS_LABEL[s]}
            </button>
          )
        })}
    </div>
  )

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--adm-line-strong)] pb-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.35em] text-[var(--adm-dim)]">
            FEEDBACK <span className="text-[var(--adm-cinnabar)]">/</span> 反馈
          </p>
          <h1 className="mt-2 font-serif text-3xl font-black tracking-tight">反馈管理</h1>
          <p className="mt-1 font-mono text-xs tracking-widest text-[var(--adm-dim)]">
            共 {data?.total ?? '—'} 条 · 按提交时间倒序
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="font-mono text-xs tracking-widest text-[var(--adm-dim)]">状态</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="adm-input adm-select"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {notice.node}
      {actionError && <p className="mt-4 text-sm text-[var(--adm-cinnabar)]">{actionError}</p>}

      {loading ? (
        <div className="mt-6 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-11" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6">
          <ErrorState message={error} onRetry={refetch} />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={status ? '该状态下暂无反馈' : '暂无反馈'}
            desc={status ? '切换到「全部」看看其他状态的反馈。' : '公开站提交的反馈会出现在这里。'}
            borderClassName="border-[var(--adm-line)]"
          />
        </div>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto border border-[var(--adm-line)]">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-[var(--adm-line-strong)] text-left">
                  {['时间', '类型', '对象', '内容', '联系方式', '状态'].map((h) => (
                    <th key={h} className="px-4 py-3 font-mono text-xs font-normal tracking-widest text-[var(--adm-dim)]">
                      {h}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-mono text-xs font-normal tracking-widest text-[var(--adm-dim)]">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-[var(--adm-line)] transition-colors hover:bg-[var(--adm-raised)]"
                  >
                    <td
                      className={`whitespace-nowrap px-4 py-3 align-top font-mono text-xs tracking-wider text-[var(--adm-dim)] ${
                        item.status === 'pending'
                          ? 'shadow-[inset_2px_0_0_var(--adm-cinnabar)]'
                          : ''
                      }`}
                    >
                      {fmtTime(item.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 align-top">{item.feedback_type || '—'}</td>
                    <td className="max-w-24 truncate px-4 py-3 align-top text-[var(--adm-dim)]">
                      {targetLabel(item.target_type)}
                    </td>
                    <td className="max-w-72 px-4 py-3 align-top">
                      <button
                        onClick={() => setDetail(item)}
                        className={`line-clamp-2 text-left transition-colors hover:text-[var(--adm-cinnabar)] ${
                          item.status === 'pending' ? 'font-medium text-[var(--adm-text)]' : 'text-[var(--adm-dim)]'
                        }`}
                      >
                        {item.message}
                      </button>
                    </td>
                    <td className="max-w-36 truncate px-4 py-3 align-top font-mono text-xs text-[var(--adm-dim)]">
                      {item.contact || item.email || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <VerdictSeal status={item.status} animate={stampedIds.has(item.id)} />
                    </td>
                    <td className="px-4 py-2 align-top">{actionButtons(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="font-mono text-xs tracking-widest text-[var(--adm-dim)]">
              第 {data?.page ?? 1} / {totalPages} 页 · 共 {data?.total ?? 0} 条
            </p>
            <div className="flex gap-2">
              <button
                className="adm-btn adm-btn-outline adm-btn-sm disabled:opacity-50"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                上一页
              </button>
              <button
                className="adm-btn adm-btn-outline adm-btn-sm disabled:opacity-50"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                下一页
              </button>
            </div>
          </div>
        </>
      )}

      {detail && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 animate-fade-in bg-black/60" onClick={() => setDetail(null)} />
          <div className="adm-panel absolute inset-y-0 right-0 flex w-full max-w-lg animate-drawer-in flex-col border-l border-[var(--adm-line-strong)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--adm-line)] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.3em] text-[var(--adm-dim)]">
                  DETAIL <span className="text-[var(--adm-cinnabar)]">/</span> 详情
                </p>
                <h2 className="mt-1.5 font-serif text-lg font-black">反馈详情</h2>
              </div>
              <button
                onClick={() => setDetail(null)}
                aria-label="关闭"
                className="px-2 text-lg leading-none text-[var(--adm-dim)] hover:text-[var(--adm-text)]"
              >
                ×
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">提交时间</dt>
                  <dd className="mt-1.5 font-mono text-xs">{fmtTime(detail.created_at)}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">状态</dt>
                  <dd className="mt-1.5">
                    <StatusBadge status={detail.status} />
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">类型</dt>
                  <dd className="mt-1.5">{detail.feedback_type || '—'}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">对象</dt>
                  <dd className="mt-1.5">
                    {targetLabel(detail.target_type)}
                    {detail.target_id &&
                      (detail.target_type === 'heritage' || detail.target_type === 'artifact') && (
                        <>
                          （
                          <a
                            href={`/${detail.target_type}/${detail.target_id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--adm-cinnabar)] link-under"
                          >
                            查看条目
                          </a>
                          ）
                        </>
                      )}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">联系方式</dt>
                  <dd className="mt-1.5">{detail.contact || '—'}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">邮箱</dt>
                  <dd className="mt-1.5 break-all">{detail.email || '—'}</dd>
                </div>
              </dl>
              <div>
                <p className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">内容</p>
                <p className="mt-2 whitespace-pre-wrap border border-[var(--adm-line)] bg-[var(--adm-bg)] px-4 py-3 leading-7">
                  {detail.message}
                </p>
              </div>
              {detail.attachment && (
                <div>
                  <p className="font-mono text-[11px] tracking-[0.2em] text-[var(--adm-dim)]">附件</p>
                  <a
                    href={detail.attachment}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-sm text-[var(--adm-cinnabar)] link-under"
                  >
                    查看附件
                  </a>
                </div>
              )}
            </div>
            {isReviewer && (
              <div className="flex items-center justify-between gap-3 border-t border-[var(--adm-line)] px-6 py-4">
                <span className="font-mono text-xs tracking-widest text-[var(--adm-dim)]">流转为</span>
                <div className="flex flex-wrap justify-end gap-2">
                  {TRANSITIONS.filter((s) => s !== detail.status).map((s) => (
                    <button
                      key={s}
                      className="adm-btn adm-btn-outline adm-btn-sm disabled:opacity-50"
                      disabled={busyId === detail.id}
                      onClick={() => transition(detail, s)}
                    >
                      {STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
