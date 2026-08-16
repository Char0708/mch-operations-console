import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import WorkbenchView from '../WorkbenchView.vue'

const { push, workbenchRequest } = vi.hoisted(() => ({
  push: vi.fn(),
  workbenchRequest: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>()
  return { ...actual, opsApi: { ...actual.opsApi, workbench: workbenchRequest } }
})

const summary = {
  totalSlots: 14,
  publishedCount: 5,
  draftCount: 3,
  pendingReviewCount: 2,
  pendingPublishCount: 1,
  missingCount: 4,
  coveragePercent: 71,
}

function setSession(role: 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'PLATFORM_ADMIN') {
  localStorage.setItem('mch-ops-session', JSON.stringify({
    accountId: `${role.toLowerCase()}-account`,
    sessionToken: 'token',
    role,
    profileStatus: 'READY',
    synthetic: true,
  }))
}

async function mountWorkbench(role: 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'PLATFORM_ADMIN' = 'PLATFORM_ADMIN') {
  setSession(role)
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(WorkbenchView, { global: { plugins: [pinia] } })
  await flushPromises()
  return wrapper
}

describe('业务工作台', () => {
  beforeEach(() => {
    localStorage.clear()
    push.mockReset()
    workbenchRequest.mockReset().mockResolvedValue(summary)
  })

  it('在明确分区中呈现真实合同的五类核心指标且不伪造业务数据', async () => {
    const wrapper = await mountWorkbench()

    expect(wrapper.get('[data-testid="business-workbench"]')).toBeTruthy()
    const metrics = wrapper.get('[data-testid="workbench-metrics"]')
    expect(metrics.text()).toContain('内容覆盖率71%')
    expect(metrics.text()).toContain('10/14 个槽位已有内容')
    expect(metrics.text()).toContain('缺失内容4')
    expect(metrics.text()).toContain('待复核2')
    expect(metrics.text()).toContain('待发布1')
    expect(metrics.text()).toContain('已发布5')
    expect(wrapper.text()).not.toMatch(/活跃用户|Jane|增长率|增长\s*\d|\+\d+%/)
  })

  it('使用 Stitch 轻盈工作台的概览条与业务流布局，不再呈现深色业务关注块', async () => {
    const wrapper = await mountWorkbench()

    expect(wrapper.get('[data-testid="workbench-overview-strip"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="workbench-flow"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="workbench-focus"]').classes()).toContain('signal-panel')
    expect(wrapper.find('.focus-card').exists()).toBe(false)
  })

  it('五张指标卡使用工作台专属玻璃试装且业务指标保持不变', async () => {
    const wrapper = await mountWorkbench()
    const cards = wrapper.get('[data-testid="workbench-metrics"]').findAll('.metric-card')

    expect(cards).toHaveLength(5)
    expect(cards.every((card) => card.classes().includes('metric-glass-trial'))).toBe(true)
    expect(cards.map((card) => card.text()).join('')).toContain('71%')
    expect(cards.map((card) => card.text()).join('')).toContain('4')
    expect(cards.map((card) => card.text()).join('')).toContain('2')
    expect(cards.map((card) => card.text()).join('')).toContain('1')
    expect(cards.map((card) => card.text()).join('')).toContain('5')
  })

  it('除欢迎区外为工作台卡片统一立体层次并保留红色快捷卡片语义', async () => {
    const wrapper = await mountWorkbench()
    const metrics = wrapper.get('[data-testid="workbench-metrics"]').findAll('.metric-card')
    const quickActions = wrapper.get('[data-testid="workbench-quick-actions"]').findAll('button')

    expect(wrapper.get('.welcome-panel').classes()).not.toContain('depth-card')
    expect(metrics.every((card) => card.classes().includes('depth-card'))).toBe(true)
    expect(wrapper.get('[data-testid="workbench-overview-strip"]').classes()).toContain('depth-card')
    expect(wrapper.get('[data-testid="workbench-todos"]').classes()).toContain('depth-card')
    expect(wrapper.get('[data-testid="workbench-flow"]').classes()).toContain('depth-card')
    expect(wrapper.get('[data-testid="workbench-focus"]').classes()).toContain('depth-card')
    expect(quickActions.every((card) => card.classes().includes('reference-click-card'))).toBe(true)
  })

  it('保留三类待办、查看全部及其准确查询路由', async () => {
    const wrapper = await mountWorkbench()
    const todo = wrapper.get('[data-testid="workbench-todos"]')

    expect(todo.text()).toContain('处理待复核内容')
    expect(todo.text()).toContain('补齐内容缺口')
    expect(todo.text()).toContain('完成待发布事项')

    await todo.get('[data-testid="todo-review"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents?status=IN_REVIEW')
    await todo.get('[data-testid="todo-missing"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents?missing=true')
    await todo.get('[data-testid="todo-publish"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents?status=APPROVED')
    await todo.get('[data-testid="todo-all"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents')
  })

  it('保留四个快捷入口路由并只向可编辑角色显示新建内容', async () => {
    const editor = await mountWorkbench('CONTENT_EDITOR')
    const quick = editor.get('[data-testid="workbench-quick-actions"]')

    expect(quick.findAll('button')).toHaveLength(4)
    await quick.get('[data-testid="quick-contents"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents')
    await quick.get('[data-testid="quick-create"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents/new')
    await quick.get('[data-testid="quick-reviews"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents?status=IN_REVIEW')
    expect(quick.text()).toContain('已发布内容')
    expect(quick.find('[data-testid="quick-feedback"]').exists()).toBe(false)
    await quick.get('[data-testid="quick-published"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents?status=PUBLISHED')

    editor.unmount()
    const reviewer = await mountWorkbench('CONTENT_REVIEWER')
    expect(reviewer.get('[data-testid="workbench-quick-actions"]').findAll('button')).toHaveLength(3)
    expect(reviewer.find('[data-testid="quick-create"]').exists()).toBe(false)
  })

  it('呈现业务关注区并围绕缺失槽位和状态连续性', async () => {
    const wrapper = await mountWorkbench()
    const focus = wrapper.get('[data-testid="workbench-focus"]')

    expect(focus.text()).toContain('优先补齐缺失槽位')
    expect(focus.text()).toContain('4 个内容槽位未建立')
    expect(focus.text()).toContain('保持状态连续')
    expect(focus.text()).toContain('草稿提交')
    expect(focus.text()).toContain('复核与发布')
  })

  it('加载期间展示状态且请求失败时呈现错误信息', async () => {
    let resolveRequest!: (value: typeof summary) => void
    workbenchRequest.mockReturnValueOnce(new Promise((resolve) => { resolveRequest = resolve }))
    setSession('PLATFORM_ADMIN')
    const pinia = createPinia()
    const loadingWrapper = mount(WorkbenchView, { global: { plugins: [pinia] } })
    expect(loadingWrapper.get('[data-testid="workbench-loading"]').text()).toContain('正在加载业务汇总')
    resolveRequest(summary)
    await flushPromises()
    expect(loadingWrapper.find('[data-testid="workbench-loading"]').exists()).toBe(false)

    loadingWrapper.unmount()
    workbenchRequest.mockRejectedValueOnce(new Error('工作台接口暂不可用'))
    const errorWrapper = await mountWorkbench()
    expect(errorWrapper.get('[data-testid="workbench-error"]').text()).toContain('工作台接口暂不可用')
  })
})
