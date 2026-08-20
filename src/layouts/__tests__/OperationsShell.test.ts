import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import OperationsShell from '../OperationsShell.vue'

const { push, route } = vi.hoisted(() => ({
  push: vi.fn(),
  route: { path: '/workbench' },
}))

vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ push }),
}))

const RouterLinkStub = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots, attrs }) {
    return () => h('a', { ...attrs, href: props.to }, slots.default?.())
  },
})

function mountShell() {
  return mount(OperationsShell, {
    global: {
      plugins: [createPinia()],
      stubs: {
        RouterLink: RouterLinkStub,
        RouterView: defineComponent(() => () => h('section', { 'data-testid': 'business-page-slot' })),
      },
    },
  })
}

describe('运营后台全局外壳', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('mch-ops-session', JSON.stringify({
      accountId: '10000000000000000000000000000003',
      accountDisplayId: 'OP0003',
      sessionToken: 'token',
      role: 'PLATFORM_ADMIN',
      profileStatus: 'READY',
      synthetic: true,
    }))
    setActivePinia(createPinia())
    route.path = '/workbench'
    push.mockReset()
  })

  it('只展示准入菜单并保留三级内容路径', () => {
    const wrapper = mountShell()

    expect(wrapper.get('nav').text()).toContain('业务工作台')
    expect(wrapper.get('nav').text()).toContain('内容管理')
    expect(wrapper.get('nav').text()).toContain('怀孕')
    expect(wrapper.get('a[href="/contents"]').text()).toBe('每日变化')
    expect(wrapper.text()).not.toMatch(/服务运营|用户服务|数据运营|渠道|系统设置/)
  })

  it('账户标签只显示短展示编号且不暴露内部主键', () => {
    const wrapper = mountShell()
    const chip = wrapper.get('.account-chip')

    expect(chip.text()).toContain('OP0003')
    expect(chip.text()).not.toContain('10000000000000000000000000000003')
    expect(chip.text()).not.toContain('10000000')
  })

  it('可展开收起内容菜单并同步可访问状态', async () => {
    const wrapper = mountShell()
    const toggle = wrapper.get('[data-testid="content-nav-toggle"]')

    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[data-testid="content-nav-tree"]').exists()).toBe(true)

    await toggle.trigger('click')

    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-testid="content-nav-tree"]').exists()).toBe(false)
  })

  it('所有业务页统一使用参考搜索框并保持固定顶栏', () => {
    const wrapper = mountShell()

    expect(wrapper.get('.ops-topbar').classes()).toContain('fixed-topbar')
    const search = wrapper.get('[data-testid="reference-search"]')
    expect(search.classes()).toContain('ops-search-field')
    expect(search.get('input').attributes('aria-label')).toBe('全局搜索')
    expect(search.get('input').attributes('placeholder')).toBe('搜索内容标题或槽位')
    expect(search.findAll('input')).toHaveLength(1)
    expect(search.find('svg').exists()).toBe(true)
    expect(search.find('.grid').exists()).toBe(false)
    expect(search.find('#filter-icon').exists()).toBe(false)

    route.path = '/contents'
    const contentWrapper = mountShell()
    expect(contentWrapper.get('[data-testid="reference-search"]').classes()).toContain('ops-search-field')
    expect(contentWrapper.get('.ops-topbar').classes()).toContain('fixed-topbar')
  })

  it('工作台试装为展开导航树提供透明表面标记', () => {
    const wrapper = mountShell()

    expect(wrapper.get('[data-testid="content-nav-tree"]').classes()).toContain('nav-tree-transparent')
    expect(wrapper.get('a[href="/contents"]').classes()).toContain('nav-hover-lift')
  })

  it('内容页同样保持导航树透明并允许独立收起怀孕分组', async () => {
    route.path = '/contents'
    const wrapper = mountShell()
    const pregnancyToggle = wrapper.get('[data-testid="pregnancy-nav-toggle"]')

    expect(wrapper.get('[data-testid="content-nav-tree"]').classes()).toContain('nav-tree-transparent')
    expect(wrapper.get('a[href="/contents"]').classes()).toContain('nav-leaf-transparent')
    expect(pregnancyToggle.element.tagName).toBe('BUTTON')
    expect(pregnancyToggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('a[href="/contents"]').exists()).toBe(true)

    await pregnancyToggle.trigger('click')

    expect(pregnancyToggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('a[href="/contents"]').exists()).toBe(false)
  })

  it('正确高亮工作台与内容流程路径', async () => {
    const workbenchWrapper = mountShell()

    expect(workbenchWrapper.get('a[href="/workbench"]').classes()).toContain('active')
    expect(workbenchWrapper.get('[data-testid="content-nav-toggle"]').classes()).not.toContain('active')

    route.path = '/reviews/content-1/version-1'
    const contentWrapper = mountShell()

    expect(contentWrapper.get('a[href="/workbench"]').classes()).not.toContain('active')
    expect(contentWrapper.get('[data-testid="content-nav-toggle"]').classes()).toContain('active')
    expect(contentWrapper.get('a[href="/contents"]').classes()).toContain('active')
  })

  it('保留业务正文承载插槽', () => {
    const wrapper = mountShell()

    expect(wrapper.get('main[data-testid="business-content"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="business-page-slot"]')).toBeTruthy()
  })

  it('退出时清理既有会话并回到登录页', async () => {
    const wrapper = mountShell()

    expect(wrapper.text()).toContain('平台管理员')
    await wrapper.get('button[aria-label="退出登录"]').trigger('click')

    expect(localStorage.getItem('mch-ops-session')).toBeNull()
    expect(push).toHaveBeenCalledWith('/login')
  })
})
