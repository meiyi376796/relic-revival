import type { components } from '../api/generated'

/**
 * 轻量类型化 API client。类型来自 backend FastAPI 自动生成的
 * `src/api/generated.ts`（`npm run api:types` 重新生成，需后端已启动）。
 * 开发期由 Vite 把 `/api` 代理到后端。
 */

type HeritageOut = components['schemas']['HeritageOut']
type ArtifactOut = components['schemas']['ArtifactOut']
type RegionOut = components['schemas']['RegionOut']
export type { HeritageOut, ArtifactOut, RegionOut }

const BASE = '/api'

function qs(params?: Record<string, string | number | undefined>): string {
  if (!params) return ''
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    ...init,
  })
  if (!res.ok) {
    let message = `请求失败（${res.status}）`
    try {
      const body = await res.json()
      if (body?.detail) {
        message = typeof body.detail === 'string' ? body.detail : message
      }
    } catch {
      /* ignore parse errors */
    }
    throw new ApiError(res.status, message)
  }
  return res.json() as Promise<T>
}

export type Page<T> = {
  page: number
  page_size: number
  total: number
  items: T[]
}

export const api = {
  heritages: (page = 1, pageSize = 100) =>
    request<Page<HeritageOut>>(`${BASE}/heritages${qs({ page, page_size: pageSize })}`),

  heritage: (id: string) => request<HeritageOut>(`${BASE}/heritages/${id}`),

  artifacts: (page = 1, pageSize = 100) =>
    request<Page<ArtifactOut>>(`${BASE}/artifacts${qs({ page, page_size: pageSize })}`),

  artifact: (id: string) => request<ArtifactOut>(`${BASE}/artifacts/${id}`),

  regions: (page = 1, pageSize = 100) =>
    request<Page<RegionOut>>(`${BASE}/regions${qs({ page, page_size: pageSize })}`),

  search: (q: string, page = 1, pageSize = 100) =>
    request<{ heritages: Page<HeritageOut>; artifacts: Page<ArtifactOut> }>(
      `${BASE}/search${qs({ q, page, page_size: pageSize })}`,
    ),

  submitFeedback: (body: components['schemas']['FeedbackCreate']) =>
    request<components['schemas']['FeedbackOut']>(`${BASE}/feedback`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
}