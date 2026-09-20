import ResourcePage, { type ResourceConfig } from '../../components/admin/ResourcePage'
import { CheckList, Field, FormSection, GalleryField, ImageField, StatusSelect } from '../../components/admin/fields'
import StatusBadge from '../../components/admin/Badge'
import { useFetch } from '../../hooks/useApi'
import { adminApi, type ArtifactOut } from '../../lib/api'
import type { components } from '../../api/generated'

type ArtifactIn = components['schemas']['ArtifactIn']

type Draft = {
  name: string
  era: string
  category: string
  description: string
  unearthed_from: string
  current_location: string
  story: string
  cover_image: string
  media_urls: string[]
  status: string
  heritage_ids: string[]
}

const inputCls = 'adm-input w-full'

const emptyDraft = (): Draft => ({
  name: '',
  era: '',
  category: '',
  description: '',
  unearthed_from: '',
  current_location: '',
  story: '',
  cover_image: '',
  media_urls: [],
  status: 'demo',
  heritage_ids: [],
})

function toDraft(a: ArtifactOut): Draft {
  return {
    name: a.name,
    era: a.era ?? '',
    category: a.category ?? '',
    description: a.description ?? '',
    unearthed_from: a.unearthed_from ?? '',
    current_location: a.current_location ?? '',
    story: a.story ?? '',
    cover_image: a.cover_image ?? '',
    media_urls: a.media.map((m) => m.url),
    status: a.status,
    heritage_ids: a.heritages.map((h) => h.id),
  }
}

function toBody(d: Draft): ArtifactIn {
  return {
    name: d.name.trim(),
    era: d.era.trim() || null,
    category: d.category.trim() || null,
    description: d.description.trim() || null,
    unearthed_from: d.unearthed_from.trim() || null,
    current_location: d.current_location.trim() || null,
    story: d.story.trim() || null,
    cover_image: d.cover_image.trim() || null,
    // 图集总是整体提交：draft 从现有数据初始化，空数组即清空
    media_urls: d.media_urls,
    status: d.status,
    heritage_ids: d.heritage_ids.length ? d.heritage_ids : null,
  }
}

function ArtifactForm({ draft, patch }: { draft: Draft; patch: (p: Partial<Draft>) => void }) {
  const heritages = useFetch(() => adminApi.heritages.list('', 1, 100))

  return (
    <>
      <FormSection title="基本信息" />
      <Field label="名称" required>
        <input value={draft.name} onChange={(e) => patch({ name: e.target.value })} className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="时代">
          <input value={draft.era} onChange={(e) => patch({ era: e.target.value })} className={inputCls} />
        </Field>
        <Field label="类别">
          <input value={draft.category} onChange={(e) => patch({ category: e.target.value })} className={inputCls} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="出土地点">
          <input
            value={draft.unearthed_from}
            onChange={(e) => patch({ unearthed_from: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="现藏地">
          <input
            value={draft.current_location}
            onChange={(e) => patch({ current_location: e.target.value })}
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
      <Field label="故事">
        <textarea
          value={draft.story}
          onChange={(e) => patch({ story: e.target.value })}
          rows={4}
          className={`${inputCls} resize-y leading-7`}
        />
      </Field>
      <FormSection title="关联与状态" />
      <Field label="关联非遗">
        <CheckList
          options={(heritages.data?.items ?? []).map((h) => ({ value: h.id, label: h.name }))}
          values={draft.heritage_ids}
          onChange={(v) => patch({ heritage_ids: v })}
        />
      </Field>
      <Field label="状态">
        <StatusSelect value={draft.status} onChange={(v) => patch({ status: v })} />
      </Field>
    </>
  )
}

const config: ResourceConfig<ArtifactOut, Draft, ArtifactIn> = {
  title: '文物',
  eyebrow: 'ARTIFACT',
  list: (q, page, pageSize) => adminApi.artifacts.list(q, page, pageSize),
  create: (body) => adminApi.artifacts.create(body),
  update: (id, body) => adminApi.artifacts.update(id, body),
  remove: (id) => adminApi.artifacts.remove(id),
  emptyDraft,
  toDraft,
  toBody,
  itemName: (a) => a.name,
  validate: (d) => (d.name.trim() ? null : '请填写名称。'),
  columns: [
    { label: '名称', render: (a) => <span className="font-medium">{a.name}</span> },
    { label: '类别', render: (a) => a.category ?? '—' },
    { label: '时代', render: (a) => a.era ?? '—' },
    {
      label: '关联非遗',
      render: (a) => (
        <span className="line-clamp-2 max-w-56 text-[var(--adm-dim)]">
          {a.heritages.length ? a.heritages.map((h) => h.name).join('、') : '—'}
        </span>
      ),
    },
    { label: '状态', render: (a) => <StatusBadge status={a.status} /> },
  ],
  Form: ArtifactForm,
}

export default function AdminArtifactsPage() {
  return <ResourcePage {...config} />
}
