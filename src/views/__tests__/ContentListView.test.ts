import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ContentListView from '../ContentListView.vue'
import type { ContentSlot, ContentStatus } from '../../services/contracts'

const { push, replace, slotsRequest, createRevisionRequest, routeQuery } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  slotsRequest: vi.fn(),
  createRevisionRequest: vi.fn(),
  routeQuery: {} as Record<string, string>,
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: routeQuery }),
  useRouter: () => ({ push, replace }),
}))

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>()
  return { ...actual, opsApi: { ...actual.opsApi, slots: slotsRequest, createRevision: createRevisionRequest } }
})

function makeSlot(day: number, type: 'BABY_CHANGE' | 'MOM_CHANGE', status: ContentStatus | null): ContentSlot {
  const stem = type === 'BABY_CHANGE' ? 'BABY' : 'MOM'
  const hasContent = status !== null
  return {
    slotCode: `PREG_W20_D${day}_${stem}`,
    pregnancyWeek: 20,
    dayOffset: day,
    contentTypeCode: type,
    contentTypeLabel: type === 'BABY_CHANGE' ? '宝宝变化' : '妈妈变化',
    contentId: hasContent ? `content-${day}-${stem}` : null,
    versionId: hasContent ? `version-${day}-${stem}` : null,
    versionNumber: hasContent ? day + 1 : null,
    title: hasContent ? `孕20周+${day}天${type === 'BABY_CHANGE' ? '宝宝' : '妈妈'}变化` : null,
    status,
    revision: hasContent ? 1 : null,
    authorActorId: hasContent ? 'author' : null,
    reviewerActorId: status === 'PUBLISHED' ? 'reviewer' : null,
    updatedAt: hasContent ? `2026-08-${String(day + 1).padStart(2, '0')}T10:00:00Z` : null,
  }
}

const statuses: Array<[ContentStatus | null, ContentStatus | null]> = [
  ['DRAFT', 'PUBLISHED'],
  ['IN_REVIEW', 'APPROVED'],
  ['PUBLISHED', null],
  [null, null],
  ['REJECTED', 'DRAFT'],
  ['APPROVED', 'PUBLISHED'],
  ['PUBLISHED', 'IN_REVIEW'],
]

const slots = statuses.flatMap(([baby, mom], day) => [
  makeSlot(day, 'BABY_CHANGE', baby),
  makeSlot(day, 'MOM_CHANGE', mom),
])

function setSession(role: 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'PLATFORM_ADMIN') {
  localStorage.setItem('mch-ops-session', JSON.stringify({
    accountId: `${role.toLowerCase()}-account`,
    sessionToken: 'token',
    role,
    profileStatus: 'READY',
    synthetic: true,
  }))
}

async function mountList(role: 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'PLATFORM_ADMIN' = 'PLATFORM_ADMIN') {
  setSession(role)
  setActivePinia(createPinia())
  const wrapper = mount(ContentListView, { global: { plugins: [createPinia()] } })
  await flushPromises()
  return wrapper
}

describe('每日变化内容管理列表', () => {
  beforeEach(() => {
    localStorage.clear()
    push.mockReset()
    replace.mockReset()
    createRevisionRequest.mockReset().mockResolvedValue({ contentId: 'content-0-MOM', versionId: 'successor-draft' })
    slotsRequest.mockReset().mockResolvedValue({
      items: slots,
      summary: {
        totalSlots: 14,
        publishedCount: 4,
        draftCount: 2,
        inReviewCount: 2,
        approvedCount: 2,
        missingCount: 3,
      },
    })
    Object.keys(routeQuery).forEach((key) => delete routeQuery[key])
  })

  it('在明确区域中将真实14个槽位组合为孕20周的7行且不提供虚假孕周', async () => {
    const wrapper = await mountList()

    expect(wrapper.get('[data-testid="daily-content-list"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="content-list-filters"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="content-list-summary"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="content-list-table"]')).toBeTruthy()
    expect(wrapper.findAll('[data-testid="pregnancy-day-row"]')).toHaveLength(7)
    expect(wrapper.findAll('[data-testid="content-slot"]')).toHaveLength(14)
    expect(wrapper.text()).toContain('孕20周+0天')
    expect(wrapper.text()).toContain('孕20周+6天')
    expect(wrapper.get('[data-testid="pregnancy-week-filter"]').attributes('data-current-label')).toBe('孕20周')
    expect(wrapper.text()).not.toContain('孕21周')
    expect(wrapper.text()).not.toContain('孕22周')
  })

  it('用紧凑语义信息带呈现正文标题与五项统计而不恢复厚重汇总卡', async () => {
    const wrapper = await mountList()

    expect(wrapper.get('[data-testid="content-list-header"]').get('h1').text()).toBe('每日变化内容管理')

    const summary = wrapper.get('[data-testid="content-list-summary"]')
    expect(summary.element.tagName).toBe('DL')
    expect(summary.findAll('dt')).toHaveLength(5)
    expect(summary.findAll('dd')).toHaveLength(5)
    expect(summary.text()).toContain('总槽位14')
    expect(summary.text()).toContain('缺失3')
    expect(wrapper.find('.summary-card').exists()).toBe(false)
  })

  it('移除无意义的内容类型筛选并让草稿、待处理、缺失统计自动筛选', async () => {
    const wrapper = await mountList()
    const summary = wrapper.get('[data-testid="content-list-summary"]')

    expect(summary.text()).toContain('总槽位14')
    expect(summary.text()).toContain('已发布4')
    expect(summary.text()).toContain('草稿2')
    expect(summary.text()).toContain('待处理4')
    expect(summary.text()).toContain('缺失3')

    expect(wrapper.find('[data-testid="content-type-filter"]').exists()).toBe(false)

    await wrapper.get('[data-testid="summary-draft-filter"]').trigger('click')
    expect(wrapper.findAll('[data-testid="pregnancy-day-row"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="summary-draft-filter"]').classes()).toContain('active')

    await wrapper.get('[data-testid="summary-pending-filter"]').trigger('click')
    expect(wrapper.findAll('[data-testid="pregnancy-day-row"]')).toHaveLength(3)

    await wrapper.get('[data-testid="summary-missing-filter"]').trigger('click')
    expect(wrapper.findAll('[data-testid="pregnancy-day-row"]')).toHaveLength(2)

    await wrapper.get('[data-testid="missing-only-filter"]').setValue(false)
    await wrapper.get('[data-testid="content-search-filter"]').setValue('孕20周+4天宝宝')
    expect(wrapper.findAll('[data-testid="pregnancy-day-row"]')).toHaveLength(1)
    expect(wrapper.get('[data-testid="pregnancy-day-row"]').text()).toContain('孕20周+4天')
  })

  it('按既有状态和权限显示操作标签，并保持未发布内容的原路由分支', async () => {
    const wrapper = await mountList('PLATFORM_ADMIN')

    await wrapper.get('[data-slot-code="PREG_W20_D3_BABY"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith({ name: 'content-create', query: { slot: 'PREG_W20_D3_BABY' } })

    await wrapper.get('[data-slot-code="PREG_W20_D1_BABY"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/reviews/content-1-BABY/version-1-BABY')

    await wrapper.get('[data-slot-code="PREG_W20_D0_BABY"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents/content-0-BABY/edit')

    expect(wrapper.get('[data-slot-code="PREG_W20_D3_BABY"]').text()).toContain('新建')
    expect(wrapper.get('[data-slot-code="PREG_W20_D1_BABY"]').text()).toContain('复核')
    expect(wrapper.get('[data-slot-code="PREG_W20_D0_MOM"]').text()).toContain('编辑')
    expect(wrapper.get('[data-slot-code="PREG_W20_D0_MOM"]').text()).not.toContain('反馈')
    expect(wrapper.get('[data-slot-code="PREG_W20_D0_BABY"]').text()).toContain('编辑')
    expect(wrapper.get('[data-slot-code="PREG_W20_D0_BABY"]').classes()).toContain('ops-button--baby')
    expect(wrapper.get('[data-slot-code="PREG_W20_D0_MOM"]').classes()).toContain('ops-button--mom')
    expect(wrapper.get('.action-heading').text()).toBe('宝宝操作妈妈操作')
    expect(wrapper.get('[data-testid="content-action-key"]').classes()).toContain('action-key--large')
  })

  it('任一已发布行创建后锁定全部已发布操作，避免跨行并发创建和导航竞态', async () => {
    const wrapper = await mountList('CONTENT_EDITOR')
    let resolveRevision!: (value: { contentId: string; versionId: string }) => void
    createRevisionRequest.mockReturnValue(new Promise((resolve) => { resolveRevision = resolve }))
    const firstPublishedAction = wrapper.get('[data-slot-code="PREG_W20_D0_MOM"]')
    const otherPublishedAction = wrapper.get('[data-slot-code="PREG_W20_D2_BABY"]')

    await firstPublishedAction.trigger('click')
    await otherPublishedAction.trigger('click')

    expect(createRevisionRequest).toHaveBeenCalledTimes(1)
    expect(createRevisionRequest).toHaveBeenCalledWith('content-0-MOM', 'version-0-MOM')
    expect(firstPublishedAction.attributes('disabled')).toBeDefined()
    expect(otherPublishedAction.attributes('disabled')).toBeDefined()

    resolveRevision({ contentId: 'content-0-MOM', versionId: 'successor-draft' })
    await flushPromises()
    expect(push).toHaveBeenLastCalledWith('/contents/content-0-MOM/edit')
  })

  it('复核者对已发布行只查看精确版本，创建失败则在列表正文保留可读错误与原数据', async () => {
    const reviewer = await mountList('CONTENT_REVIEWER')
    const reviewerAction = reviewer.get('[data-slot-code="PREG_W20_D0_MOM"]')
    expect(reviewerAction.text()).toContain('查看')
    await reviewerAction.trigger('click')
    expect(push).toHaveBeenLastCalledWith('/reviews/content-0-MOM/version-0-MOM')
    expect(createRevisionRequest).not.toHaveBeenCalled()
    reviewer.unmount()

    createRevisionRequest.mockRejectedValue(new Error('后继草稿暂时无法创建'))
    const editor = await mountList('PLATFORM_ADMIN')
    await editor.get('[data-slot-code="PREG_W20_D0_MOM"]').trigger('click')
    await flushPromises()

    expect(editor.get('[data-testid="content-list-error"]').text()).toContain('后继草稿暂时无法创建')
    expect(editor.findAll('[data-testid="pregnancy-day-row"]')).toHaveLength(7)
    expect(editor.get('[data-slot-code="PREG_W20_D0_MOM"]').text()).toContain('编辑')
  })

  it('只向有编辑权限的会话展示页级新建入口', async () => {
    const reviewer = await mountList('CONTENT_REVIEWER')
    expect(reviewer.find('[data-testid="create-content-button"]').exists()).toBe(false)

    reviewer.unmount()
    const editor = await mountList('CONTENT_EDITOR')
    expect(editor.get('[data-testid="create-content-button"]').classes()).toContain('ops-button--solid')
    await editor.get('[data-testid="create-content-button"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith('/contents/new')
  })

  it('使用统一搜索、复选框与玻璃下拉并为长标题提供悬浮滚动容器', async () => {
    const wrapper = await mountList()

    expect(wrapper.get('[data-testid="content-search-control"]').classes()).toContain('ops-search-field')
    expect(wrapper.get('[data-testid="missing-checkbox"]').classes()).toContain('ops-checkbox')
    expect(wrapper.findAll('.ops-glass-select')).toHaveLength(2)
    expect(wrapper.findAll('.slot-title')).toHaveLength(14)
    expect(wrapper.findAll('.depth-card')).toHaveLength(3)
  })

  it('长标题悬浮时滚动到完整末尾并使用双倍速度', async () => {
    const wrapper = await mountList()
    const viewport = wrapper.findAll('.slot-title-viewport')[0]
    const title = viewport.get('.slot-title')

    Object.defineProperty(viewport.element, 'clientWidth', { configurable: true, value: 100 })
    Object.defineProperty(title.element, 'scrollWidth', { configurable: true, value: 160 })

    await viewport.trigger('mouseenter')

    expect(viewport.classes()).toContain('is-scrolling')
    expect(title.attributes('style')).toContain('--slot-title-shift: -68px')
    expect(title.attributes('style')).toContain('--slot-title-duration: 1.3s')

    await viewport.trigger('mouseleave')
    expect(viewport.classes()).not.toContain('is-scrolling')
  })
})
