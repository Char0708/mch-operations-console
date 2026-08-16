import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Lightfall from '../../components/login/Lightfall.vue'
import LoginView from '../LoginView.vue'

const { push } = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { redirect: '/contents' } }),
  useRouter: () => ({ push }),
}))

function mountLogin() {
  return mount(LoginView, {
    global: {
      plugins: [createPinia()],
    },
  })
}

describe('运营账户登录页', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    push.mockReset()
    vi.restoreAllMocks()
  })

  it('提供独立的全屏动态背景和登录卡片且不引入虚假入口', () => {
    const wrapper = mountLogin()
    const lightfall = wrapper.getComponent(Lightfall)

    expect(wrapper.get('.login-page').classes()).toContain('login-page-immersive')
    expect(wrapper.get('.login-lightfall').attributes('aria-hidden')).toBe('true')
    expect(lightfall.props('speed')).toBe(0.5)
    expect(lightfall.props('streakCount')).toBe(2)
    expect(lightfall.props('density')).toBe(0.6)
    expect(wrapper.get('.login-card').classes()).toContain('login-card-glass')
    expect(wrapper.find('.login-logo').exists()).toBe(false)
    expect(wrapper.get('h1').text()).toBe('母婴儿童全周期健康服务平台')
    expect(wrapper.get('h1').classes()).toContain('login-title')
    expect(wrapper.find('.login-intro p').exists()).toBe(false)
    expect(wrapper.get('form').text()).toContain('运营账号')
    expect(wrapper.get('form').text()).toContain('密码')
    expect(wrapper.findAll('a')).toHaveLength(0)
  })

  it('缺失字段时保持原提示且不发起请求', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mountLogin()

    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[role="alert"]').text()).toContain('请输入账号和密码。')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('提交期间展示四环载入反馈并保持按钮禁用', async () => {
    let resolveRequest!: (value: unknown) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise((resolve) => { resolveRequest = resolve })))
    const wrapper = mountLogin()
    await wrapper.get('input[autocomplete="username"]').setValue('operator')
    await wrapper.get('input[autocomplete="current-password"]').setValue('password')

    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('button[type="submit"]').attributes()).toHaveProperty('disabled')
    expect(wrapper.get('.login-loading').attributes('aria-label')).toBe('正在登录')
    expect(wrapper.findAll('.pl__ring')).toHaveLength(4)

    resolveRequest({
      ok: true,
      status: 201,
      json: async () => ({
        data: { accountId: 'operator', sessionToken: 'token', role: 'CONTENT_EDITOR', profileStatus: 'READY', synthetic: true },
      }),
    })
    await flushPromises()

    expect(wrapper.find('.login-loading').exists()).toBe(false)
    expect(push).toHaveBeenCalledWith('/contents')
  })

  it('服务端错误结束后恢复表单并显示原错误语义', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: 'AUTHENTICATION_FAILED', message: '运营账号或密码不匹配。' } }),
    }))
    const wrapper = mountLogin()
    await wrapper.get('input[autocomplete="username"]').setValue('operator')
    await wrapper.get('input[autocomplete="current-password"]').setValue('bad')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('运营账号或密码不匹配。')
    expect(wrapper.get('button[type="submit"]').attributes()).not.toHaveProperty('disabled')
  })
})
