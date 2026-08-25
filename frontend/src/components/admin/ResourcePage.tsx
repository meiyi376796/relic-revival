import { useState, type ComponentType, type FormEvent, type ReactNode } from 'react'
import { useFetch } from '../../hooks/useApi'
import type { Page } from '../../lib/api'
import { EmptyState, ErrorState } from '../State'
import { Skeleton } from '../Skeleton'
import { useNotice } from '../../hooks/useNotice'

const PAGE_SIZE = 20

export type ResourceColumn<T> = {
  label: string
  render: (item: T) => ReactNode
  className?: string
}

/**
 * 资源页配置：列表、表单与 CRUD 全部经此注入，
 * 非遗 / 文物 / 传承人 / 地区四个页面共用同一套交互。
 */
export type ResourceConfig<T extends { id: string }, D, B> = {
  /** 资源中文名，如「非遗」，用于标题与按钮文案 */
  title: string
  /** 眉题英文，如「HERITAGE」，与中文名组成编目签条 */
  eyebrow: string
  searchPlaceholder?: string
  list: (q: string, page: number, pageSize: number) => Promise<Page<T>>
  create: (body: B) => Promise<unknown>
  update: (id: string, body: B) => Promise<unknown>
  remove: (id: string) => Promise<unknown>
  emptyDraft: () => D
  toDraft: (item: T) => D
  toBody: (draft: D) => B
  itemName: (item: T) => string
  columns: ResourceColumn<T>[]
  Form: ComponentType<{ draft: D; patch: (p: Partial<D>) => void }>
  /** 返回错误文案则阻止保存 */
  validate?: (draft: D) => string | null
}

export default function ResourcePage<T extends { id: string }, D, B>(cfg: ResourceConfig<T, D, B>) {
  const [q, setQ] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading, error, refetch } = useFetch(
    () => cfg.list(keyword, page, PAGE_SIZE),
    [keyword, page],
  )
  const [editing, setEditing] = useState<T | 'new' | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const notice = useNotice()

  const items = data?.items ?? []
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  const search = (e: FormEvent) => {
    e.preventDefault()
    setPage(1)
    setKeyword(q.trim())
  }
  const clearSearch = () => {
    setQ('')
    setPage(1)
    setKeyword('')
  }

  const onDelete = async (item: T) => {
    if (!window.confirm(`确定删除「${cfg.itemName(item)}」？此操作不可撤销。`)) return
    setBusyId(item.id)
    setActionError(null)
    try {
      await cfg.remove(item.id)
      notice.show(`已删除「${cfg.itemName(item)}」。`)
      // 删掉本页最后一条时回退一页，避免停在空页
      if (items.length === 1 && page > 1) setPage(page - 1)
      else refetch()
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : '删除失败，请稍后重试')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--adm-line-strong)] pb-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.35em] text-[var(--adm-dim)]">
            {cfg.eyebrow} <span className="text-[var(--adm-cinnabar)]">/</span> {cfg.title}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-black tracking-tight">{cfg.title}管理</h1>
        </div>
        <div className="flex items-center gap-5">
          <p className="font-mono text-xs tracking-widest text-[var(--adm-dim)]">
            共 {data?.total ?? '—'} 条
          </p>
          <button className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>
            新建{cfg.title}
          </button>
        </div>
      </div>

      <form onSubmit={search} className="mt-6 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={cfg.searchPlaceholder ?? '按名称关键字搜索'}
          className="adm-input w-72"
        />
        <button type="submit" className="adm-btn adm-btn-outline">
          搜索
        </button>
        {keyword && (
          <button type="button" onClick={clearSearch} className="adm-btn adm-btn-outline">
            清空
          </button>
        )}
      </form>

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
            title={keyword ? '没有匹配的条目' : `暂无${cfg.title}`}
            desc={keyword ? '试试其他关键字。' : `点击右上角「新建${cfg.title}」录入第一条。`}
            borderClassName="border-[var(--adm-line)]"
          />
        </div>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto border border-[var(--adm-line)]">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-[var(--adm-line-strong)] text-left">
                  {cfg.columns.map((c) => (
                    <th key={c.label} className="px-4 py-3 font-mono text-xs font-normal tracking-widest text-[var(--adm-dim)]">
                      {c.label}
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
                    {cfg.columns.map((c) => (
                      <td key={c.label} className={`px-4 py-3 align-top ${c.className ?? ''}`}>
                        {c.render(item)}
                      </td>
                    ))}
                    <td className="px-4 py-2 align-top">
                      <div className="flex justify-end gap-2">
                        <button className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setEditing(item)}>
                          编辑
                        </button>
                        <button
                          className="adm-btn adm-btn-cinnabar adm-btn-sm disabled:opacity-50"
                          disabled={busyId === item.id}
                          onClick={() => onDelete(item)}
                        >
                          删除
                        </button>
                      </div>
                    </td>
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

      {editing !== null && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 animate-fade-in bg-black/60" onClick={() => setEditing(null)} />
          <div className="adm-panel absolute inset-y-0 right-0 flex w-full max-w-lg animate-drawer-in flex-col border-l border-[var(--adm-line-strong)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--adm-line)] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.3em] text-[var(--adm-dim)]">
                  {editing === 'new' ? (
                    <>NEW <span className="text-[var(--adm-cinnabar)]">/</span> 新建</>
                  ) : (
                    <>EDIT <span className="text-[var(--adm-cinnabar)]">/</span> 编辑</>
                  )}
                </p>
                <h2 className="mt-1.5 font-serif text-lg font-black">
                  {editing === 'new' ? `新建${cfg.title}` : `编辑${cfg.title}：${cfg.itemName(editing)}`}
                </h2>
              </div>
              <button
                onClick={() => setEditing(null)}
                aria-label="关闭"
                className="px-2 text-lg leading-none text-[var(--adm-dim)] hover:text-[var(--adm-text)]"
              >
                ×
              </button>
            </div>
            <DrawerForm
              key={editing === 'new' ? 'new' : editing.id}
              cfg={cfg}
              editing={editing}
              onClose={() => setEditing(null)}
              onSaved={() => {
                notice.show(
                  editing === 'new'
                    ? `已新建${cfg.title}。`
                    : `已保存「${cfg.itemName(editing)}」。`,
                )
                refetch()
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function DrawerForm<T extends { id: string }, D, B>({
  cfg,
  editing,
  onClose,
  onSaved,
}: {
  cfg: ResourceConfig<T, D, B>
  editing: T | 'new'
  onClose: () => void
  onSaved: () => void
}) {
  const [draft, setDraft] = useState<D>(() =>
    editing === 'new' ? cfg.emptyDraft() : cfg.toDraft(editing),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const patch = (p: Partial<D>) => setDraft((d) => ({ ...d, ...p }))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const invalid = cfg.validate?.(draft)
    if (invalid) {
      setError(invalid)
      return
    }
    setSaving(true)
    setError(null)
    try {
      const body = cfg.toBody(draft)
      if (editing === 'new') await cfg.create(body)
      else await cfg.update(editing.id, body)
      onSaved()
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <cfg.Form draft={draft} patch={patch} />
        {error && <p className="text-sm text-[var(--adm-cinnabar)]">{error}</p>}
      </div>
      <div className="flex items-center gap-3 border-t border-[var(--adm-line)] px-6 py-4">
        <button type="submit" disabled={saving} className="adm-btn adm-btn-primary disabled:opacity-50">
          {saving ? '保存中…' : '保存'}
        </button>
        <button type="button" onClick={onClose} className="adm-btn adm-btn-outline">
          取消
        </button>
      </div>
    </form>
  )
}
