import ResourcePage, { type ResourceConfig } from '../../components/admin/ResourcePage'
import { Field, FormSection, StatusSelect } from '../../components/admin/fields'
import StatusBadge from '../../components/admin/Badge'
import { adminApi, type RegionOut } from '../../lib/api'
import type { components } from '../../api/generated'

type RegionIn = components['schemas']['RegionIn']

type Draft = {
  name: string
  code: string
  description: string
  longitude: string
  latitude: string
  level: string
  status: string
}

const inputCls = 'adm-input w-full'

const emptyDraft = (): Draft => ({
  name: '',
  code: '',
  description: '',
  longitude: '',
  latitude: '',
  level: '',
  status: 'demo',
})

function toDraft(r: RegionOut): Draft {
  return {
    name: r.name,
    code: r.code ?? '',
    description: r.description ?? '',
    longitude: r.longitude != null ? String(r.longitude) : '',
    latitude: r.latitude != null ? String(r.latitude) : '',
    level: r.level ?? '',
    status: r.status,
  }
}

function toBody(d: Draft): RegionIn {
  return {
    name: d.name.trim(),
    code: d.code.trim() || null,
    description: d.description.trim() || null,
    longitude: d.longitude ? Number(d.longitude) : null,
    latitude: d.latitude ? Number(d.latitude) : null,
    level: d.level.trim() || null,
    status: d.status,
  }
}

function RegionForm({ draft, patch }: { draft: Draft; patch: (p: Partial<Draft>) => void }) {
  return (
    <>
      <FormSection title="基本信息" />
      <Field label="名称" required>
        <input value={draft.name} onChange={(e) => patch({ name: e.target.value })} className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="编号">
          <input
            value={draft.code}
            onChange={(e) => patch({ code: e.target.value })}
            placeholder="如 HB-01"
            className={inputCls}
          />
        </Field>
        <Field label="级别">
          <input
            value={draft.level}
            onChange={(e) => patch({ level: e.target.value })}
            placeholder="如 省级"
            className={inputCls}
          />
        </Field>
      </div>
      <FormSection title="坐标" />
      <div className="grid grid-cols-2 gap-4">
        <Field label="经度">
          <input
            type="number"
            step="any"
            value={draft.longitude}
            onChange={(e) => patch({ longitude: e.target.value })}
            placeholder="如 116.405285"
            className={inputCls}
          />
        </Field>
        <Field label="纬度">
          <input
            type="number"
            step="any"
            value={draft.latitude}
            onChange={(e) => patch({ latitude: e.target.value })}
            placeholder="如 39.904989"
            className={inputCls}
          />
        </Field>
      </div>
      <FormSection title="简介与状态" />
      <Field label="简介">
        <textarea
          value={draft.description}
          onChange={(e) => patch({ description: e.target.value })}
          rows={3}
          className={`${inputCls} resize-y leading-7`}
        />
      </Field>
      <Field label="状态">
        <StatusSelect value={draft.status} onChange={(v) => patch({ status: v })} />
      </Field>
    </>
  )
}

const config: ResourceConfig<RegionOut, Draft, RegionIn> = {
  title: '地区',
  eyebrow: 'REGION',
  list: (q, page, pageSize) => adminApi.regions.list(q, page, pageSize),
  create: (body) => adminApi.regions.create(body),
  update: (id, body) => adminApi.regions.update(id, body),
  remove: (id) => adminApi.regions.remove(id),
  emptyDraft,
  toDraft,
  toBody,
  itemName: (r) => r.name,
  validate: (d) => {
    if (!d.name.trim()) return '请填写名称。'
    if (d.longitude && Number.isNaN(Number(d.longitude))) return '经度必须是数字。'
    if (d.latitude && Number.isNaN(Number(d.latitude))) return '纬度必须是数字。'
    return null
  },
  columns: [
    { label: '名称', render: (r) => <span className="font-medium">{r.name}</span> },
    { label: '编号', render: (r) => <span className="font-mono text-xs">{r.code ?? '—'}</span> },
    { label: '级别', render: (r) => r.level ?? '—' },
    {
      label: '经纬度',
      render: (r) => (
        <span className="font-mono text-xs text-[var(--adm-dim)]">
          {r.longitude != null && r.latitude != null ? `${r.longitude}, ${r.latitude}` : '—'}
        </span>
      ),
    },
    { label: '状态', render: (r) => <StatusBadge status={r.status} /> },
  ],
  Form: RegionForm,
}

export default function AdminRegionsPage() {
  return <ResourcePage {...config} />
}
