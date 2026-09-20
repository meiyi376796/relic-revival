import ResourcePage, { type ResourceConfig } from '../../components/admin/ResourcePage'
import { CheckList, Field, FormSection, GalleryField, ImageField, StatusSelect } from '../../components/admin/fields'
import StatusBadge from '../../components/admin/Badge'
import { useFetch } from '../../hooks/useApi'
import { adminApi, type HeritageOut } from '../../lib/api'
import type { components } from '../../api/generated'

type HeritageIn = components['schemas']['HeritageIn']

type Draft = {
  name: string
  category: string
  era: string
  description: string
  contemporary: string
  cover_image: string
  media_urls: string[]
  sort: string
  status: string
  region_id: string
  artifact_ids: string[]
}

const inputCls = 'adm-input w-full'

const emptyDraft = (): Draft => ({
  name: '',
  category: '',
  era: '',
  description: '',
  contemporary: '',
  cover_image: '',
  media_urls: [],
  sort: '0',
  status: 'demo',
  region_id: '',
  artifact_ids: [],
})

function toDraft(h: HeritageOut): Draft {
  return {
    name: h.name,
    category: h.category ?? '',
    era: h.era ?? '',
    description: h.description ?? '',
    contemporary: h.contemporary ?? '',
    cover_image: h.cover_image ?? '',
    media_urls: h.media.map((m) => m.url),
    sort: String(h.sort),
    status: h.status,
    region_id: h.region?.id ?? '',
    artifact_ids: h.artifacts.map((a) => a.id),
  }
}

function toBody(d: Draft): HeritageIn {
  return {
    name: d.name.trim(),
    category: d.category.trim() || null,
    era: d.era.trim() || null,
    description: d.description.trim() || null,
    contemporary: d.contemporary.trim() || null,
    cover_image: d.cover_image.trim() || null,
    // 图集总是整体提交：draft 从现有数据初始化，空数组即清空
    media_urls: d.media_urls,
    sort: Number.parseInt(d.sort, 10) || 0,
    status: d.status,
    region_id: d.region_id || null,
    artifact_ids: d.artifact_ids.length ? d.artifact_ids : null,
  }
}

function HeritageForm({ draft, patch }: { draft: Draft; patch: (p: Partial<Draft>) => void }) {
  const regions = useFetch(() => adminApi.regions.list('', 1, 100))
  const artifacts = useFetch(() => adminApi.artifacts.list('', 1, 100))

  return (
    <>
      <FormSection title="基本信息" />
      <Field label="名称" required>
        <input value={draft.name} onChange={(e) => patch({ name: e.target.value })} className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="类别">
          <input value={draft.category} onChange={(e) => patch({ category: e.target.value })} className={inputCls} />
        </Field>
        <Field label="时代">
          <input value={draft.era} onChange={(e) => patch({ era: e.target.value })} className={inputCls} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="所属地区">
          <select
            value={draft.region_id}
            onChange={(e) => patch({ region_id: e.target.value })}
            className={`${inputCls} adm-select`}
          >
            <option value="">未指定</option>
            {(regions.data?.items ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="排序（越小越靠前）">
          <input
            type="number"
            value={draft.sort}
            onChange={(e) => patch({ sort: e.target.value })}
            className={inputCls}
          />
        </Field>
      </div>
      <FormSection title="图文" />
      <Field label="封面图">
        <ImageField value={draft.cover_image} onChange={(url) => patch({ cover_image: url })} />
      </Field>
      <Field label="图集">
        <GalleryField value={draft.media_urls} onChange={(urls) => patch({ media_urls: urls })} />
      </Field>
      <Field label="简介" hint="支持 Markdown 语法">
        <textarea
          value={draft.description}
          onChange={(e) => patch({ description: e.target.value })}
          rows={3}
          className={`${inputCls} resize-y leading-7`}
        />
      </Field>
      <Field label="当代传承" hint="支持 Markdown 语法">
        <textarea
          value={draft.contemporary}
          onChange={(e) => patch({ contemporary: e.target.value })}
          rows={3}
          className={`${inputCls} resize-y leading-7`}
        />
      </Field>
      <FormSection title="关联与状态" />
      <Field label="关联文物">
        <CheckList
          options={(artifacts.data?.items ?? []).map((a) => ({ value: a.id, label: a.name }))}
          values={draft.artifact_ids}
          onChange={(v) => patch({ artifact_ids: v })}
        />
      </Field>
      <Field label="状态">
        <StatusSelect value={draft.status} onChange={(v) => patch({ status: v })} />
      </Field>
    </>
  )
}

const config: ResourceConfig<HeritageOut, Draft, HeritageIn> = {
  title: '非遗',
  eyebrow: 'HERITAGE',
  list: (q, page, pageSize) => adminApi.heritages.list(q, page, pageSize),
  create: (body) => adminApi.heritages.create(body),
  update: (id, body) => adminApi.heritages.update(id, body),
  remove: (id) => adminApi.heritages.remove(id),
  emptyDraft,
  toDraft,
  toBody,
  itemName: (h) => h.name,
  validate: (d) => (d.name.trim() ? null : '请填写名称。'),
  columns: [
    { label: '名称', render: (h) => <span className="font-medium">{h.name}</span> },
    { label: '类别', render: (h) => h.category ?? '—' },
    { label: '时代', render: (h) => h.era ?? '—' },
    { label: '地区', render: (h) => h.region?.name ?? '—' },
    { label: '排序', render: (h) => <span className="font-mono text-xs text-[var(--adm-dim)]">{h.sort}</span> },
    { label: '状态', render: (h) => <StatusBadge status={h.status} /> },
  ],
  Form: HeritageForm,
}

export default function AdminHeritagesPage() {
  return <ResourcePage {...config} />
}
