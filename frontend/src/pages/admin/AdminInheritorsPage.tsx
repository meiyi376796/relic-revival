import ResourcePage, { type ResourceConfig } from '../../components/admin/ResourcePage'
import { Field, FormSection, ImageField, StatusSelect } from '../../components/admin/fields'
import StatusBadge from '../../components/admin/Badge'
import { useFetch } from '../../hooks/useApi'
import { adminApi } from '../../lib/api'
import type { components } from '../../api/generated'

type InheritorIn = components['schemas']['InheritorIn']
type InheritorAdminOut = components['schemas']['InheritorAdminOut']

type Draft = {
  name: string
  bio: string
  avatar: string
  status: string
  heritage_id: string
}

const inputCls = 'adm-input w-full'

const emptyDraft = (): Draft => ({
  name: '',
  bio: '',
  avatar: '',
  status: 'demo',
  heritage_id: '',
})

function toDraft(i: InheritorAdminOut): Draft {
  return {
    name: i.name,
    bio: i.bio ?? '',
    avatar: i.avatar ?? '',
    status: i.status,
    heritage_id: i.heritage_id,
  }
}

function toBody(d: Draft): InheritorIn {
  return {
    name: d.name.trim(),
    bio: d.bio.trim() || null,
    avatar: d.avatar.trim() || null,
    status: d.status,
    heritage_id: d.heritage_id,
  }
}

function InheritorForm({ draft, patch }: { draft: Draft; patch: (p: Partial<Draft>) => void }) {
  const heritages = useFetch(() => adminApi.heritages.list('', 1, 100))

  return (
    <>
      <FormSection title="基本信息" />
      <Field label="姓名" required>
        <input value={draft.name} onChange={(e) => patch({ name: e.target.value })} className={inputCls} />
      </Field>
      <Field label="所属非遗" required>
        <select
          value={draft.heritage_id}
          onChange={(e) => patch({ heritage_id: e.target.value })}
          className={`${inputCls} adm-select`}
        >
          <option value="">请选择</option>
          {(heritages.data?.items ?? []).map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="头像">
        <ImageField value={draft.avatar} onChange={(url) => patch({ avatar: url })} />
      </Field>
      <Field label="简介">
        <textarea
          value={draft.bio}
          onChange={(e) => patch({ bio: e.target.value })}
          rows={4}
          className={`${inputCls} resize-y leading-7`}
        />
      </Field>
      <FormSection title="状态" />
      <Field label="状态">
        <StatusSelect value={draft.status} onChange={(v) => patch({ status: v })} />
      </Field>
    </>
  )
}

const base = {
  title: '传承人',
  eyebrow: 'INHERITOR',
  list: (q: string, page: number, pageSize: number) => adminApi.inheritors.list(q, page, pageSize),
  create: (body: InheritorIn) => adminApi.inheritors.create(body),
  update: (id: string, body: InheritorIn) => adminApi.inheritors.update(id, body),
  remove: (id: string) => adminApi.inheritors.remove(id),
  emptyDraft,
  toDraft,
  toBody,
  itemName: (i: InheritorAdminOut) => i.name,
  validate: (d: Draft) => {
    if (!d.name.trim()) return '请填写姓名。'
    if (!d.heritage_id) return '请选择所属非遗。'
    return null
  },
  Form: InheritorForm,
}

export default function AdminInheritorsPage() {
  // 列表只回传 heritage_id，这里取一遍名录把 id 换成名称展示
  const heritages = useFetch(() => adminApi.heritages.list('', 1, 100))
  const nameOf = (id: string) => heritages.data?.items.find((h) => h.id === id)?.name ?? '—'

  const config: ResourceConfig<InheritorAdminOut, Draft, InheritorIn> = {
    ...base,
    columns: [
      { label: '姓名', render: (i) => <span className="font-medium">{i.name}</span> },
      { label: '所属非遗', render: (i) => nameOf(i.heritage_id) },
      {
        label: '简介',
        render: (i) => <span className="line-clamp-2 block max-w-72 text-[var(--adm-dim)]">{i.bio ?? '—'}</span>,
      },
      { label: '状态', render: (i) => <StatusBadge status={i.status} /> },
    ],
  }

  return <ResourcePage {...config} />
}
