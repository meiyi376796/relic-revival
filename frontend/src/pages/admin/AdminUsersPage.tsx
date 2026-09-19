import { useState, type FormEvent } from 'react'
import { adminApi } from '../../lib/api'
import { useFetch } from '../../hooks/useApi'
import { useNotice } from '../../hooks/useNotice'
import { ErrorState } from '../../components/State'
import { Skeleton } from '../../components/Skeleton'
import type { components } from '../../api/generated'

type UserOut = components['schemas']['UserOut']

const ROLE_LABEL: Record<string, string> = { editor: '编辑', reviewer: '审核' }

/** 账号管理（仅审核角色）：后台账号的列表、新建与删除；不能删除自己。 */
export default function AdminUsersPage() {
  const { data, loading, error, refetch } = useFetch(() => adminApi.users.list(), [])
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'editor' | 'reviewer'>('editor')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const notice = useNotice()

  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || password.length < 8) {
      setFormError('请填写邮箱，密码至少 8 位。')
      return
    }
    setSubmitting(true)
    setFormError(null)
    try {
      await adminApi.users.create({
        email: email.trim(),
        display_name: name.trim() || null,
        password,
        role,
      })
      setEmail('')
      setName('')
      setPassword('')
      setRole('editor')
      notice.show('账号已创建。')
      refetch()
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : '创建失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  const remove = async (u: UserOut) => {
    if (!window.confirm(`确定删除账号「${u.email}」？`)) return
    setBusyId(u.id)
    setActionError(null)
    try {
      await adminApi.users.remove(u.id)
      notice.show('账号已删除。')
      refetch()
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : '删除失败，请稍后重试')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="border-b border-[var(--adm-line-strong)] pb-5">
        <p className="font-mono text-[10px] tracking-[0.35em] text-[var(--adm-dim)]">
          ACCOUNTS <span className="text-[var(--adm-cinnabar)]">/</span> 账号
        </p>
        <h1 className="mt-2 font-serif text-3xl font-black tracking-tight">账号管理</h1>
        <p className="mt-1 font-mono text-xs tracking-widest text-[var(--adm-dim)]">
          共 {data?.length ?? '—'} 个 · 编辑管内容，审核另有反馈流转与账号管理
        </p>
      </div>

      {notice.node}
      {actionError && <p className="mt-4 text-sm text-[var(--adm-cinnabar)]">{actionError}</p>}

      <form onSubmit={create} className="adm-panel mt-6 border border-[var(--adm-line-strong)] px-5 py-4">
        <p className="font-mono text-[10px] tracking-[0.25em] text-[var(--adm-dim)]">
          NEW <span className="text-[var(--adm-cinnabar)]">/</span> 新建账号
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="邮箱"
            autoComplete="off"
            className="adm-input w-full"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="姓名（选填）"
            autoComplete="off"
            className="adm-input w-full"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="密码（至少 8 位）"
            autoComplete="new-password"
            className="adm-input w-full"
          />
          <select value={role} onChange={(e) => setRole(e.target.value as 'editor' | 'reviewer')} className="adm-input adm-select w-full">
            <option value="editor">编辑</option>
            <option value="reviewer">审核</option>
          </select>
          <button type="submit" disabled={submitting} className="adm-btn adm-btn-primary justify-self-end disabled:opacity-50">
            {submitting ? '创建中…' : '创建'}
          </button>
        </div>
        {formError && <p className="mt-3 text-sm text-[var(--adm-cinnabar)]">{formError}</p>}
      </form>

      {loading ? (
        <div className="mt-6 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-11" />
          ))}
        </div>
      ) : error || !data ? (
        <div className="mt-6">
          <ErrorState message={error ?? '加载失败，请稍后重试'} onRetry={refetch} />
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto border border-[var(--adm-line)]">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[var(--adm-line-strong)] text-left">
                {['邮箱', '姓名', '角色', '创建时间'].map((h) => (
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
              {data.map((u) => (
                <tr key={u.id} className="border-t border-[var(--adm-line)] transition-colors hover:bg-[var(--adm-raised)]">
                  <td className="whitespace-nowrap px-4 py-3 align-top">{u.email}</td>
                  <td className="max-w-36 truncate px-4 py-3 align-top">{u.display_name || '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3 align-top">
                    <span className={u.role === 'reviewer' ? 'text-[var(--adm-cinnabar)]' : 'text-[var(--adm-dim)]'}>
                      {ROLE_LABEL[u.role] ?? u.role}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 align-top font-mono text-xs tracking-wider text-[var(--adm-dim)]">
                    {u.created_at.slice(0, 10)}
                  </td>
                  <td className="px-4 py-2 align-top text-right">
                    <button
                      className="adm-btn adm-btn-outline adm-btn-sm disabled:opacity-50"
                      disabled={busyId === u.id}
                      onClick={() => remove(u)}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
