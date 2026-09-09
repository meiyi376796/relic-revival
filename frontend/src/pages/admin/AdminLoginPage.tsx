import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { adminApi, getAdminToken, setAdminRole, setAdminToken } from '../../lib/api'
import Seal from '../../components/Seal'

/** 后台登录页：深色漆面中央面板，题名「文物新生 · 库房」+ 钤印。 */
export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (getAdminToken()) return <Navigate to="/admin" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('请填写邮箱和密码。')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const res = await adminApi.login(email.trim(), password)
      setAdminToken(res.token)
      setAdminRole(res.role)
      navigate('/admin', { replace: true })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '登录失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-root flex min-h-screen items-center justify-center px-4">
      <div className="adm-lacquer adm-panel relative w-full max-w-sm border border-[var(--adm-line-strong)] px-8 py-10">
        <Seal
          text="拓"
          size={48}
          tone="cinnabar"
          className="animate-stamp absolute -top-4 right-8"
        />
        <div>
          <p className="font-mono text-[10px] tracking-[0.35em] text-[var(--adm-dim)]">
            ARCHIVE <span className="text-[var(--adm-cinnabar)]">/</span> 库房
          </p>
          <h1 className="mt-2 font-serif text-2xl font-black tracking-tight">文物新生 · 库房</h1>
        </div>
        <p className="adm-kai-note mt-2 font-kai text-sm">内容管理入口，请使用管理员账号登录。</p>

        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          <label className="block">
            <span className="font-mono text-xs tracking-widest text-[var(--adm-dim)]">邮箱</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              autoComplete="username"
              className="adm-input mt-1.5 w-full"
            />
          </label>
          <label className="block">
            <span className="font-mono text-xs tracking-widest text-[var(--adm-dim)]">密码</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="adm-input mt-1.5 w-full"
            />
          </label>

          {error && <p className="text-sm text-[var(--adm-cinnabar)]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="adm-btn adm-btn-primary w-full tracking-[0.3em] disabled:opacity-50"
          >
            {submitting ? '登录中…' : '登 录'}
          </button>
        </form>

        <p className="mt-8 border-t border-[var(--adm-line)] pt-4 text-center font-mono text-[10px] tracking-[0.25em] text-[var(--adm-dim)]">
          CURATORS ONLY <span className="text-[var(--adm-cinnabar)]">/</span> 仅限编目人员
        </p>
      </div>
    </div>
  )
}
