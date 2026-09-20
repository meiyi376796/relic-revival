import { useState, type ChangeEvent, type ReactNode } from 'react'
import { adminApi } from '../../lib/api'

/** 表单字段行：mono 拓灰标签 + 控件。 */
export function Field({
  label,
  children,
  required,
  hint,
}: {
  label: string
  children: ReactNode
  required?: boolean
  hint?: string
}) {
  return (
    <label className="block">
      <span className="font-mono text-xs tracking-widest text-[var(--adm-dim)]">
        {label}
        {required && <span className="text-[var(--adm-cinnabar)]"> *</span>}
        {hint && <span className="ml-2 font-sans text-[11px] tracking-normal opacity-70">{hint}</span>}
      </span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

/** 条目状态：演示（demo）/ 发布（published）。 */
export function StatusSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="adm-input adm-select w-full">
      <option value="demo">演示（demo）</option>
      <option value="published">发布（published）</option>
    </select>
  )
}

/** 表单分组小标题：mono 小号拓灰字 + 发丝线，给长表单分节奏。 */
export function FormSection({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 pt-1" aria-hidden>
      <span className="font-mono text-[11px] tracking-[0.25em] text-[var(--adm-dim)]">{title}</span>
      <span className="h-px flex-1 bg-[var(--adm-line)]" />
    </div>
  )
}

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'

/** 图片上传公共逻辑：选文件、调上传接口、维护 uploading/error。 */
function useImageUpload(onDone: (url: string) => void) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const res = await adminApi.uploadMedia(file)
      onDone(res.url)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '上传失败，请稍后重试')
    } finally {
      setUploading(false)
    }
  }
  return { uploading, error, pick }
}

/** 封面图：可手填地址，也可选文件上传（jpg/png/webp ≤5MB），带缩略预览。 */
export function ImageField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const { uploading, error, pick } = useImageUpload(onChange)

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="图片地址，可手填或点右侧上传"
          className="adm-input w-full"
        />
        <label className={`adm-btn adm-btn-outline shrink-0 ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
          {uploading ? '上传中…' : '上传图片'}
          <input type="file" accept={IMAGE_ACCEPT} className="hidden" disabled={uploading} onChange={pick} />
        </label>
      </div>
      {value && (
        <img src={value} alt="图片预览" className="h-24 w-24 border border-[var(--adm-line-strong)] object-cover" />
      )}
      {error && <p className="text-xs text-[var(--adm-cinnabar)]">{error}</p>}
    </div>
  )
}

/** 图集：多张图片逐个上传，缩略图可移除；列表顺序即展示顺序。 */
export function GalleryField({ value, onChange }: { value: string[]; onChange: (urls: string[]) => void }) {
  const { uploading, error, pick } = useImageUpload((url) => onChange(value.includes(url) ? value : [...value, url]))

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {value.map((u, i) => (
          <div key={u} className="relative">
            <img src={u} alt={`图集第 ${i + 1} 张`} className="h-24 w-24 border border-[var(--adm-line-strong)] object-cover" />
            <button
              type="button"
              aria-label={`移除第 ${i + 1} 张`}
              onClick={() => onChange(value.filter((x) => x !== u))}
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--adm-text)] text-xs leading-none text-[var(--adm-panel)]"
            >
              ×
            </button>
          </div>
        ))}
        <label
          className={`flex h-24 w-24 cursor-pointer items-center justify-center border border-dashed border-[var(--adm-line-strong)] text-xs text-[var(--adm-dim)] ${uploading ? 'pointer-events-none opacity-50' : ''}`}
        >
          {uploading ? '上传中…' : '+ 上传'}
          <input type="file" accept={IMAGE_ACCEPT} className="hidden" disabled={uploading} onChange={pick} />
        </label>
      </div>
      {error && <p className="text-xs text-[var(--adm-cinnabar)]">{error}</p>}
    </div>
  )
}

/** 关联条目多选：checkbox 列表。 */
export function CheckList({
  options,
  values,
  onChange,
}: {
  options: { value: string; label: string }[]
  values: string[]
  onChange: (v: string[]) => void
}) {
  if (options.length === 0) return <p className="text-xs text-[var(--adm-dim)]">暂无可选项。</p>
  const toggle = (v: string) =>
    onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v])
  return (
    <div className="adm-panel max-h-48 space-y-0.5 overflow-y-auto border border-[var(--adm-line)] p-2">
      {options.map((o) => (
        <label
          key={o.value}
          className="flex cursor-pointer items-center gap-2 px-1 py-0.5 text-sm hover:bg-[var(--adm-raised)]"
        >
          <input
            type="checkbox"
            checked={values.includes(o.value)}
            onChange={() => toggle(o.value)}
          />
          <span className="truncate">{o.label}</span>
        </label>
      ))}
    </div>
  )
}
