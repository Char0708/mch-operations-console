import { describe, expect, it } from 'vitest'
import { opsApi } from '../api'
import router from '../../router'

describe('已发布内容保持只读', () => {
  it('API 与正式路由不暴露反馈能力', () => {
    expect('feedback' in opsApi).toBe(false)
    expect(router.getRoutes().some((route) => route.path.includes('feedback'))).toBe(false)
  })
})
