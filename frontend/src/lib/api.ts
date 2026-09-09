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

type HeritageIn = components['schemas']['HeritageIn']
type ArtifactIn = components['schemas']['ArtifactIn']
type InheritorIn = components['schemas']['InheritorIn']
type RegionIn = components['schemas']['RegionIn']
type InheritorAdminOut = components['schemas']['InheritorAdminOut']
type FeedbackOut = components['schemas']['FeedbackOut']
type TokenOut = components['schemas']['TokenOut']
type MediaOut = components['schemas']['MediaOut']
type UserOut = components['schemas']['UserOut']
type UserIn = components['schemas']['UserIn']
export type { FeedbackOut }
export type FeedbackStatus = components['schemas']['FeedbackStatusIn']['status']

const BASE = '/api'

function qs(params?: Record<string, string | number | undefined>): string {
  if (!params) return ''
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

class ApiError extends Error {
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

/** 页面访问打点：sendBeacon 发送，不支持时回退 fetch；失败静默，不打断浏览。 */
export function trackPageview(path: string) {
  const body = JSON.stringify({ kind: 'pageview', value: path })
  if (navigator.sendBeacon) {
    navigator.sendBeacon(`${BASE}/stats/track`, new Blob([body], { type: 'application/json' }))
    return
  }
  fetch(`${BASE}/stats/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {})
}

/* ===== 管理后台 ===== */

const TOKEN_KEY = 'rr_admin_token'
const ROLE_KEY = 'rr_admin_role'

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAdminToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function getAdminRole(): string | null {
  return localStorage.getItem(ROLE_KEY)
}

export function setAdminRole(role: string) {
  localStorage.setItem(ROLE_KEY, role)
}

export function clearAdminToken() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
}

/**
 * 管理端请求：自动携带 Bearer token；raw 时不设 Content-Type（FormData 上传用）。
 * 401 视为登录失效：清 token 并跳回登录页。
 */
async function adminFetch<T>(path: string, init?: RequestInit, raw = false): Promise<T> {
  const token = getAdminToken()
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(raw ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  if (res.status === 401) {
    clearAdminToken()
    window.location.assign('/admin/login')
    throw new ApiError(401, '登录已过期，请重新登录')
  }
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
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

function crud<TIn, TOut>(resource: string) {
  return {
    list: (q: string, page = 1, pageSize = 20) =>
      adminFetch<Page<TOut>>(`/admin/${resource}${qs({ q, page, page_size: pageSize })}`),
    create: (body: TIn) =>
      adminFetch<TOut>(`/admin/${resource}`, { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: TIn) =>
      adminFetch<TOut>(`/admin/${resource}/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id: string) => adminFetch<void>(`/admin/${resource}/${id}`, { method: 'DELETE' }),
  }
}

export const adminApi = {
  login: (email: string, password: string) =>
    adminFetch<TokenOut>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  feedback: (status: string, page = 1, pageSize = 20) =>
    adminFetch<Page<FeedbackOut>>(`/admin/feedback${qs({ status, page, page_size: pageSize })}`),

  updateFeedback: (id: string, status: FeedbackStatus) =>
    adminFetch<FeedbackOut>(`/admin/feedback/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  heritages: crud<HeritageIn, HeritageOut>('heritages'),
  artifacts: crud<ArtifactIn, ArtifactOut>('artifacts'),
  inheritors: crud<InheritorIn, InheritorAdminOut>('inheritors'),
  regions: crud<RegionIn, RegionOut>('regions'),

  uploadMedia: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return adminFetch<MediaOut>('/admin/media', { method: 'POST', body: form }, true)
  },

  users: {
    list: () => adminFetch<UserOut[]>('/admin/users'),
    create: (body: UserIn) =>
      adminFetch<UserOut>('/admin/users', { method: 'POST', body: JSON.stringify(body) }),
    remove: (id: string) => adminFetch<void>(`/admin/users/${id}`, { method: 'DELETE' }),
  },
}

/** 后台总览统计。 */
export type AdminStats = {
  pendingFeedback: number
  heritages: number
  artifacts: number
  inheritors: number
  regions: number
}

/** 后台流量统计：访问量与检索热词。 */
export type AdminTraffic = components['schemas']['AdminTrafficOut']

export function fetchAdminTraffic(): Promise<AdminTraffic> {
  return adminFetch<AdminTraffic>('/admin/stats/traffic')
}

/**
 * 拉取总览所需的各类总数：每个列表接口只取 total（page_size=1），
 * 不拉全量数据，五个请求并行。
 */
export async function fetchAdminStats(): Promise<AdminStats> {
  const [pending, heritages, artifacts, inheritors, regions] = await Promise.all([
    adminApi.feedback('pending', 1, 1),
    adminApi.heritages.list('', 1, 1),
    adminApi.artifacts.list('', 1, 1),
    adminApi.inheritors.list('', 1, 1),
    adminApi.regions.list('', 1, 1),
  ])
  return {
    pendingFeedback: pending.total,
    heritages: heritages.total,
    artifacts: artifacts.total,
    inheritors: inheritors.total,
    regions: regions.total,
  }
}
