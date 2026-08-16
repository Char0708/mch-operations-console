import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useSessionStore } from '../../stores/session'
import { opsApi } from '../api'

describe('运营会话与角色边界', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('管理员同时拥有编辑和复核能力', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ data: { accountId: 'admin', sessionToken: 'token', role: 'PLATFORM_ADMIN', profileStatus: 'READY', synthetic: true } }),
    }))
    const store = useSessionStore()
    await store.login('admin', 'password')
    expect(store.canEdit).toBe(true)
    expect(store.canReview).toBe(true)
    expect(localStorage.getItem('mch-ops-session')).toContain('PLATFORM_ADMIN')
  })

  it('写请求包含幂等键且登录失败不保存会话', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: 'AUTHENTICATION_FAILED', message: '运营账号或密码不匹配。' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(useSessionStore().login('bad', 'bad')).rejects.toThrow('运营账号或密码不匹配')
    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Headers
    expect(headers.get('Idempotency-Key')).toMatch(/^ops_/)
    expect(localStorage.getItem('mch-ops-session')).toBeNull()
  })

  it('从精确已发布源版本创建后继草稿，并使用既有写请求边界', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ data: { contentId: 'content-published', versionId: 'version-draft-successor' } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await opsApi.createRevision('content-published', 'version-published')

    expect(result).toEqual({ contentId: 'content-published', versionId: 'version-draft-successor' })
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/ops/contents/content-published/versions', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ sourceVersionId: 'version-published' }),
    }))
    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Headers
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(headers.get('Idempotency-Key')).toMatch(/^ops_/)
  })
})
