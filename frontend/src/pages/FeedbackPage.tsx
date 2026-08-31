import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Seal from '../components/Seal'
import { api } from '../lib/api'
import { useMeta } from '../hooks/useMeta'
import type { components } from '../api/generated'

type FeedbackCreate = components['schemas']['FeedbackCreate']

const TYPES = ['内容纠错', '内容建议', '补充素材', '其他'] as const

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="font-mono text-xs tracking-widest text-stone">
        {label}
        {required && <span className="text-cinnabar"> *</span>}
      </span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

const inputCls = 'input w-full'

const META = {
  title: '反馈与纠错',
  subtitle: '发现信息有误、想补充素材或提出建议？提交后内容团队会核实并处理。',
}

export default function FeedbackPage() {
  useMeta(META.title, META.subtitle)
  const [params] = useSearchParams()
  const target = params.get('target') ?? ''
  const targetType = params.get('type') ?? undefined

  const [type, setType] = useState<string>('内容纠错')
  const [targetName, setTargetName] = useState(target)
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const messageValid = message.trim().length > 0
  const emailValid = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  const valid = messageValid && emailValid

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    setSubmitting(true)
    setError(null)
    const body: FeedbackCreate = {
      message: message.trim(),
      feedback_type: type,
      contact: contact.trim() || null,
      email: email.trim() || null,
      target_type: targetType ?? null,
    }
    try {
      await api.submitFeedback(body)
      setDone(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '提交失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-16">
        <div className="mx-auto flex max-w-lg flex-col items-center gap-5 border border-ink/25 bg-surface px-8 py-14 text-center">
          <Seal text="谢" size={64} tone="cinnabar" />
          <h1 className="font-serif text-2xl font-black tracking-tight">已收到，感谢反馈</h1>
          <p className="font-kai text-sm leading-7 text-stone">
            你的意见已进入审核流程。内容团队会核对并在必要时修正对应条目；如需回访，我们会在你留的联系方式处
            与你联系。
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn btn-primary">
              返回首页
            </Link>
            <button onClick={() => setDone(false)} className="btn btn-outline">
              再提交一条
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
      <PageHeader
        slip="反馈"
        title={META.title}
        subtitle={META.subtitle}
      />

      <form onSubmit={submit} className="mt-10 max-w-2xl space-y-7" noValidate>
        <div className="grid gap-7 sm:grid-cols-2">
          <Field label="反馈类型" required>
            <select value={type} onChange={(e) => setType(e.target.value)} className={`${inputCls} select`}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="目标对象（非遗或文物名称，可留空）">
            <input
              value={targetName}
              onChange={(e) => setTargetName(e.target.value)}
              placeholder="例如：景德镇手工制瓷技艺"
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="反馈内容" required>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            placeholder="请尽量具体描述问题或想补充的内容……"
            className={`${inputCls} resize-y leading-7`}
          />
          <div className="mt-1 text-right font-mono text-xs text-stone">{message.length} / 5000</div>
          {touched && !messageValid && (
            <p className="mt-1 text-xs text-cinnabar">请填写反馈内容。</p>
          )}
        </Field>

        <div className="grid gap-7 sm:grid-cols-2">
          <Field label="联系方式（选填）">
            <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="手机 / 微信 / 其他" className={inputCls} />
          </Field>
          <Field label="邮箱（选填）">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" className={inputCls} />
            {touched && !emailValid && <p className="mt-1 text-xs text-cinnabar">邮箱格式不正确。</p>}
          </Field>
        </div>

        {error && <p className="text-sm text-cinnabar">{error}</p>}

        <p className="font-kai text-xs leading-6 text-stone">
          提交内容仅用于本项目的内容修正与素材核验，不对外公开原始信息或联系方式。
        </p>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary btn-lg disabled:opacity-50"
          >
            {submitting ? '提交中…' : '提交反馈'}
          </button>
          <Link to="/" className="text-sm text-stone transition-colors hover:text-cinnabar">
            取消
          </Link>
        </div>
      </form>
    </div>
  )
}
