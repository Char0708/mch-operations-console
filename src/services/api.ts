import type {
  AuthResult,
  ContentSlot,
  ContentVersion,
  ReviewQueueItem,
  SlotSummary,
  Workbench,
} from './contracts'

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
const tokenKey = 'mch-ops-session'

interface Envelope<T> {
  requestId: string
  data: T
}

interface ErrorEnvelope {
  error?: { code?: string; message?: string; requestId?: string }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId?: string

  constructor(message: string, status: number, code: string, requestId?: string) {
    super(message)
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

function key() {
  return `ops_${crypto.randomUUID().replaceAll('-', '')}`
}

function currentToken() {
  const raw = localStorage.getItem(tokenKey)
  if (!raw) return null
  try {
    return (JSON.parse(raw) as AuthResult).sessionToken
  } catch {
    return null
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')
  const token = currentToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.method && init.method !== 'GET') headers.set('Idempotency-Key', key())
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers })
  const payload = (await response.json()) as Envelope<T> & ErrorEnvelope
  if (!response.ok) {
    if (response.status === 401) localStorage.removeItem(tokenKey)
    throw new ApiError(payload.error?.message ?? '请求未完成，请稍后重试。', response.status,
      payload.error?.code ?? 'REQUEST_FAILED', payload.error?.requestId)
  }
  return payload.data
}

export const opsApi = {
  login: (username: string, password: string) => request<AuthResult>('/api/v1/synthetic-auth/sessions', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  }),
  workbench: () => request<Workbench>('/api/v1/ops/workbench'),
  slots: (params = '') => request<{ items: ContentSlot[]; summary: SlotSummary }>(`/api/v1/ops/content-slots${params}`),
  reviewQueue: () => request<{ items: ReviewQueueItem[] }>('/api/v1/ops/review-queue'),
  content: (contentId: string) => request<{ contentId: string; currentPublishedVersionId: string | null; versions: ContentVersion[] }>(`/api/v1/ops/contents/${contentId}`),
  create: (payload: Record<string, unknown>) => request<ContentVersion>('/api/v1/ops/contents', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  createRevision: (contentId: string, sourceVersionId: string) => request<ContentVersion>(
    `/api/v1/ops/contents/${contentId}/versions`,
    { method: 'POST', body: JSON.stringify({ sourceVersionId }) },
  ),
  update: (version: ContentVersion, payload: Record<string, unknown>) => request<ContentVersion>(
    `/api/v1/ops/contents/${version.contentId}/versions/${version.versionId}`,
    { method: 'PUT', headers: { 'If-Match': String(version.revision) }, body: JSON.stringify(payload) },
  ),
  action: (version: ContentVersion, action: 'submit' | 'publish', payload: Record<string, unknown> = {}) =>
    request<ContentVersion>(`/api/v1/ops/contents/${version.contentId}/versions/${version.versionId}/${action}`,
      { method: 'POST', body: JSON.stringify(payload) }),
  review: (version: ContentVersion, decisionCode: string) => request<ContentVersion>(
    `/api/v1/ops/contents/${version.contentId}/versions/${version.versionId}/review-decisions`,
    { method: 'POST', body: JSON.stringify({ decisionCode }) },
  ),
}

export { tokenKey }
