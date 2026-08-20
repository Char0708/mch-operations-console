import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import ContentEditorView from '../ContentEditorView.vue'
import OpsButton from '../../components/ops/OpsButton.vue'
import OpsGlassSelect from '../../components/ops/OpsGlassSelect.vue'
import type { ContentSlot, ContentVersion, OpsRole } from '../../services/contracts'

const {
  route,
  push,
  replace,
  slotsRequest,
  contentRequest,
  createRequest,
  updateRequest,
  actionRequest,
  reviewRequest,
  createRevisionRequest,
} = vi.hoisted(() => ({
  route: { query: {} as Record<string, string>, params: {} as Record<string, string> },
  push: vi.fn(),
  replace: vi.fn(),
  slotsRequest: vi.fn(),
  contentRequest: vi.fn(),
  createRequest: vi.fn(),
  updateRequest: vi.fn(),
  actionRequest: vi.fn(),
  reviewRequest: vi.fn(),
  createRevisionRequest: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ push, replace }),
}))

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>()
  return {
    ...actual,
    opsApi: {
      ...actual.opsApi,
      slots: slotsRequest,
      content: contentRequest,
      create: createRequest,
      update: updateRequest,
      action: actionRequest,
      review: reviewRequest,
      createRevision: createRevisionRequest,
    },
  }
})

function version(overrides: Partial<ContentVersion> = {}): ContentVersion {
  return {
    contentId: 'content-1',
    versionId: 'version-1',
    versionNumber: 2,
    title: '孕20周宝宝的本周变化',
    summary: '旧摘要不再单独编辑。',
    body: '宝宝正在稳定成长。',
    targetStageCode: 'PREGNANCY_SECOND_TRIMESTER',
    contentBasis: 'SYNTHETIC_DEMO',
    sourceReference: '合成内容编辑规范',
    sourceReviewDate: '2026-09-01',
    slotCode: 'P20D3_BABY_CHANGE',
    syntheticDisplayLabel: '纯合成演示',
    status: 'DRAFT',
    authorActorId: 'editor-1',
    submittedByActorId: null,
    reviewerActorId: null,
    revision: 4,
    updatedAt: '2026-08-13T09:30:00Z',
    ...overrides,
  }
}

function slot(contentId: string | null, slotCode: string): ContentSlot {
  return {
    slotCode,
    pregnancyWeek: 20,
    dayOffset: Number(slotCode.match(/D([0-6])_/)?.[1] ?? 0),
    contentTypeCode: slotCode.includes('BABY') ? 'BABY_CHANGE' : 'MOM_CHANGE',
    contentTypeLabel: slotCode.includes('BABY') ? '宝宝变化' : '妈妈变化',
    contentId,
    versionId: contentId ? `${contentId}-version` : null,
    versionNumber: contentId ? 1 : null,
    title: contentId ? '既有每日变化' : null,
    status: contentId ? 'DRAFT' : null,
    revision: contentId ? 1 : null,
    authorActorId: contentId ? 'editor-1' : null,
    reviewerActorId: null,
    updatedAt: contentId ? '2026-08-13T09:30:00Z' : null,
  }
}

async function mountEditor() {
  const wrapper = mount(ContentEditorView)
  await flushPromises()
  return wrapper
}

function getSlotSelect(wrapper: VueWrapper, testId: string) {
  const select = wrapper.findAllComponents(OpsGlassSelect)
    .find((candidate) => candidate.attributes('data-testid') === testId)
  if (!select) throw new Error(`Missing slot selector: ${testId}`)
  return select
}

function setSession(role: OpsRole, accountId: string) {
  localStorage.setItem('mch-ops-session', JSON.stringify({
    accountId, accountDisplayId: accountId, sessionToken: 'token', role, profileStatus: 'READY', synthetic: true,
  }))
  setActivePinia(createPinia())
}

describe('内容编辑页', () => {
  beforeEach(() => {
    localStorage.clear()
    setSession('CONTENT_EDITOR', 'editor-1')
    Object.keys(route.query).forEach((key) => delete route.query[key])
    Object.keys(route.params).forEach((key) => delete route.params[key])
    push.mockReset()
    replace.mockReset()
    slotsRequest.mockReset().mockResolvedValue({ items: [], summary: {} })
    contentRequest.mockReset()
    createRequest.mockReset().mockResolvedValue(version())
    updateRequest.mockReset().mockResolvedValue(version())
    actionRequest.mockReset().mockResolvedValue(version({ status: 'IN_REVIEW' }))
    reviewRequest.mockReset().mockResolvedValue(version({ status: 'APPROVED', reviewerActorId: 'reviewer-1' }))
    createRevisionRequest.mockReset().mockResolvedValue(version({ versionId: 'version-successor', status: 'DRAFT' }))
  })

  it('只呈现槽位、每日变化文案、来源与真实位置预览，不再显示摘要和复核日期', async () => {
    const wrapper = await mountEditor()

    expect(wrapper.get('[data-testid="content-editor"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="content-metadata"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="content-body-section"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="content-source-section"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="content-preview"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="public-home-preview"]')).toBeTruthy()
    expect(wrapper.find('[data-testid="title-input"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="summary-input"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="review-date-input"]').exists()).toBe(false)
    expect(wrapper.find('.phone-shell').exists()).toBe(false)
    expect(wrapper.find('.preview-caption').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('本预览不代表当前数据已经联通')
  })

  it('复用列表页统一按钮、玻璃下拉和立体卡片视觉', async () => {
    const wrapper = await mountEditor()
    const buttons = wrapper.findAllComponents(OpsButton)

    expect(buttons).toHaveLength(3)
    expect(buttons.map((button) => button.props('variant'))).toEqual(['outline', 'outline', 'solid'])
    expect(wrapper.findAllComponents(OpsGlassSelect)).toHaveLength(3)
    expect(wrapper.findAll('.depth-card').length).toBeGreaterThanOrEqual(4)
  })

  it('由 query 把真实槽位映射为孕周、孕天和宝宝或妈妈三级选择', async () => {
    route.query.slot = 'P20D2_MOM_CHANGE'
    const wrapper = await mountEditor()
    const week = getSlotSelect(wrapper, 'slot-week-select')
    const day = getSlotSelect(wrapper, 'slot-day-select')
    const audience = getSlotSelect(wrapper, 'slot-audience-select')

    expect(week.props('modelValue')).toBe('20')
    expect(day.props('modelValue')).toBe('2')
    expect(audience.props('modelValue')).toBe('MOM')
    expect(week.props('options')).toEqual([{ value: '20', label: '孕20周' }])
    expect(day.props('options')).toEqual([
      { value: '0', label: '+0天' },
      { value: '1', label: '+1天' },
      { value: '2', label: '+2天' },
      { value: '3', label: '+3天' },
      { value: '4', label: '+4天' },
      { value: '5', label: '+5天' },
      { value: '6', label: '+6天' },
    ])
    expect(audience.props('options')).toEqual([
      { value: 'BABY', label: '宝宝变化' },
      { value: 'MOM', label: '妈妈变化' },
    ])
  })

  it('三级选择共同派生并通过既有 slotCode 字段提交真实槽位', async () => {
    route.query.slot = 'P20D2_MOM_CHANGE'
    const wrapper = await mountEditor()

    getSlotSelect(wrapper, 'slot-day-select').vm.$emit('update:modelValue', '5')
    await nextTick()
    getSlotSelect(wrapper, 'slot-audience-select').vm.$emit('update:modelValue', 'BABY')
    await nextTick()
    await wrapper.get('[data-testid="daily-copy-input"]').setValue('宝宝今天正在继续成长。')
    await wrapper.get('[data-testid="save-draft-button"]').trigger('click')
    await flushPromises()

    expect(createRequest).toHaveBeenCalledWith(expect.objectContaining({ slotCode: 'P20D5_BABY_CHANGE' }))
  })

  it('非法槽位 query 会归一为 R1 首个真实槽位且不会提交越界编码', async () => {
    route.query.slot = 'P20D99_MOM_CHANGE'
    const wrapper = await mountEditor()

    expect(wrapper.findAllComponents(OpsGlassSelect).map((select) => select.props('modelValue')))
      .toEqual(['20', '0', 'BABY'])

    await wrapper.get('[data-testid="daily-copy-input"]').setValue('宝宝今天正在继续成长。')
    await wrapper.get('[data-testid="save-draft-button"]').trigger('click')
    await flushPromises()

    expect(createRequest).toHaveBeenCalledWith(expect.objectContaining({ slotCode: 'P20D0_BABY_CHANGE' }))
  })

  it('状态过程位于顶部 banner，右侧仅保留群众端真实位置预览', async () => {
    const wrapper = await mountEditor()
    const commandBar = wrapper.get('[data-testid="editor-command-bar"]')
    const sideCards = wrapper.get('[data-testid="editor-preview-rail"]').findAll(':scope > section')

    expect(commandBar.find('[data-testid="content-workflow-status"]').exists()).toBe(true)
    expect(commandBar.findAllComponents(OpsButton)).toHaveLength(0)
    expect(sideCards).toHaveLength(1)
    expect(sideCards[0].attributes('data-testid')).toBe('content-preview')
    expect(wrapper.get('[data-testid="editor-preview-rail"]').find('[data-testid="content-workflow-status"]').exists()).toBe(false)
  })

  it('新建页顶部状态卡省略账户动作提示，同时保留完整流程与责任人信息', async () => {
    const wrapper = await mountEditor()
    const workflow = wrapper.get('[data-testid="content-workflow-status"]')

    expect(workflow.find('[data-testid="account-action-hint"]').exists()).toBe(false)
    expect(workflow.findAll('[aria-label="内容状态过程"] > li')).toHaveLength(4)
    expect(workflow.findAll('.actor-grid > div')).toHaveLength(3)
    expect(workflow.text()).toContain('业务运营 · editor-1')
  })

  it('状态卡只显示短账户编号并继续用内部主键判断权限', async () => {
    const adminId = '10000000000000000000000000000003'
    const editorId = '10000000000000000000000000000001'
    const reviewerId = '10000000000000000000000000000002'
    localStorage.setItem('mch-ops-session', JSON.stringify({
      accountId: adminId,
      accountDisplayId: 'OP0003',
      sessionToken: 'token',
      role: 'PLATFORM_ADMIN',
      profileStatus: 'READY',
      synthetic: true,
    }))
    setActivePinia(createPinia())
    route.params.contentId = 'content-short-display-id'
    contentRequest.mockResolvedValue({
      contentId: route.params.contentId,
      currentPublishedVersionId: null,
      versions: [version({
        status: 'REJECTED',
        authorActorId: editorId,
        submittedByActorId: editorId,
        reviewerActorId: reviewerId,
      })],
    })

    const wrapper = await mountEditor()
    const workflow = wrapper.get('[data-testid="content-workflow-status"]')

    expect(workflow.text()).toContain('平台管理员 · OP0003')
    expect(workflow.text()).toContain('OP0001')
    expect(workflow.text()).toContain('OP0002')
    expect(workflow.text()).not.toContain(adminId)
    expect(workflow.text()).not.toContain(editorId)
    expect(workflow.text()).not.toContain(reviewerId)
    expect(wrapper.find('[data-testid="publish-button"]').exists()).toBe(false)
  })

  it.each(['DRAFT', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED'] as const)('%s 与新建入口使用同一紧凑状态过程卡 DOM', async (status) => {
    route.params.contentId = `content-${status.toLowerCase()}`
    contentRequest.mockResolvedValue({
      contentId: route.params.contentId,
      currentPublishedVersionId: status === 'PUBLISHED' ? 'version-1' : null,
      versions: [version({ status, submittedByActorId: status === 'DRAFT' ? null : 'editor-1', reviewerActorId: ['APPROVED', 'REJECTED', 'PUBLISHED'].includes(status) ? 'reviewer-1' : null })],
    })
    const wrapper = await mountEditor()
    const workflow = wrapper.get('[data-testid="content-workflow-status"]')

    expect(workflow.findAll('[aria-label="内容状态过程"] > li')).toHaveLength(4)
    expect(workflow.findAll('.actor-grid > div')).toHaveLength(3)
    expect(workflow.find('[data-testid="account-action-hint"]').exists()).toBe(false)
  })

  it('所有状态动作统一位于来源信息之后的独立操作区', async () => {
    const wrapper = await mountEditor()
    const railCards = wrapper.get('[data-testid="editor-form-rail"]').findAll(':scope > section')
    const actions = wrapper.get('[data-testid="editor-action-bar"]')

    expect(railCards.at(-2)?.attributes('data-testid')).toBe('content-source-section')
    expect(railCards.at(-1)?.attributes('data-testid')).toBe('editor-action-bar')
    expect(actions.findAllComponents(OpsButton)).toHaveLength(3)
    expect(actions.get('[data-testid="back-to-list-button"]')).toBeTruthy()
    expect(actions.get('[data-testid="save-draft-button"]')).toBeTruthy()
    expect(actions.get('[data-testid="submit-review-button"]')).toBeTruthy()
  })

  it('每日变化文案为空时阻止保存，并把真实展示限制收敛到 32 字', async () => {
    const wrapper = await mountEditor()
    const input = wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]')

    expect(input.attributes('maxlength')).toBe('32')
    await wrapper.get('[data-testid="save-draft-button"]').trigger('click')

    expect(wrapper.get('[data-testid="editor-error"]').text()).toContain('请填写每日变化文案')
    expect(createRequest).not.toHaveBeenCalled()
  })

  it('新建保存把单一文案兼容映射到既有合同并清空不再使用的摘要和复核日期', async () => {
    route.query.slot = 'P20D2_BABY_CHANGE'
    const wrapper = await mountEditor()
    await wrapper.get('[data-testid="daily-copy-input"]').setValue('  宝宝今天开始对声音更敏感。  ')
    await wrapper.get('[data-testid="source-input"]').setValue('  内部合成依据  ')
    await wrapper.get('[data-testid="submit-review-button"]').trigger('click')
    await flushPromises()

    expect(createRequest).toHaveBeenCalledWith({
      title: '宝宝今天开始对声音更敏感。',
      summary: null,
      body: '宝宝今天开始对声音更敏感。',
      targetStageCode: 'PREGNANCY_SECOND_TRIMESTER',
      contentBasis: 'SYNTHETIC_DEMO',
      sourceReference: '内部合成依据',
      sourceReviewDate: null,
      slotCode: 'P20D2_BABY_CHANGE',
    })
    expect(actionRequest).toHaveBeenCalledWith(expect.objectContaining({ versionId: 'version-1' }), 'submit')
    expect(replace).toHaveBeenCalledWith('/contents/content-1/edit')
  })

  it('编辑旧稿用正文初始化每日文案、显示更新时间、锁定槽位并保留旧复核日期', async () => {
    route.params.contentId = 'content-edit'
    contentRequest.mockResolvedValue({
      contentId: 'content-edit',
      currentPublishedVersionId: null,
      versions: [version({ contentId: 'content-edit', slotCode: 'P20D5_MOM_CHANGE' })],
    })
    const wrapper = await mountEditor()

    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.value).toBe('宝宝正在稳定成长。')
    expect(wrapper.get('[data-testid="content-metadata"]').text()).toContain('更新时间')
    expect(wrapper.get('[data-testid="content-metadata"]').text()).toContain('2026/08/13')
    expect(wrapper.findAllComponents(OpsGlassSelect).map((select) => select.props('modelValue'))).toEqual(['20', '5', 'MOM'])
    expect(wrapper.findAllComponents(OpsGlassSelect).map((select) => select.props('disabled'))).toEqual([true, true, true])

    await wrapper.get('[data-testid="daily-copy-input"]').setValue('妈妈今天需要更多休息。')
    await wrapper.get('[data-testid="save-draft-button"]').trigger('click')
    await flushPromises()

    expect(updateRequest).toHaveBeenCalledWith(expect.objectContaining({ contentId: 'content-edit' }), expect.objectContaining({
      title: '妈妈今天需要更多休息。',
      summary: null,
      body: '妈妈今天需要更多休息。',
      sourceReviewDate: '2026-09-01',
    }))
  })

  it('真实位置预览只更新当前宝宝或妈妈行，不再渲染虚构标题与摘要卡', async () => {
    const wrapper = await mountEditor()
    await wrapper.get('[data-testid="daily-copy-input"]').setValue('宝宝今天会对熟悉声音做出反应。')
    getSlotSelect(wrapper, 'slot-day-select').vm.$emit('update:modelValue', '6')
    getSlotSelect(wrapper, 'slot-audience-select').vm.$emit('update:modelValue', 'MOM')
    await nextTick()
    await wrapper.get('[data-testid="daily-copy-input"]').setValue('妈妈今天可能更容易感到疲劳。')

    const preview = wrapper.get('[data-testid="public-home-preview"]')
    expect(preview.text()).toContain('宝宝变化')
    expect(preview.text()).toContain('妈妈变化')
    expect(preview.text()).toContain('妈妈今天可能更容易感到疲劳。')
    expect(preview.get('.public-change-row--mom').classes()).toContain('is-active')
    expect(preview.text()).not.toContain('内容标题将在这里显示')
    expect(preview.text()).not.toContain('摘要和正文')
  })

  it('聚焦来源输入后从既有槽位收集、去重并模糊筛选历史引用', async () => {
    slotsRequest.mockResolvedValue({
      items: [slot('content-a', 'P20D0_BABY_CHANGE'), slot('content-b', 'P20D0_MOM_CHANGE')],
      summary: {},
    })
    contentRequest.mockImplementation((contentId: string) => Promise.resolve({
      contentId,
      currentPublishedVersionId: null,
      versions: [version({
        contentId,
        sourceReference: contentId === 'content-a' ? '国家卫生健康委孕期保健指南' : '世界卫生组织孕产妇保健指南',
      })],
    }))
    const wrapper = await mountEditor()
    const input = wrapper.get('[data-testid="source-input"]')

    await input.trigger('focus')
    await flushPromises()
    await input.setValue('国家')

    const suggestions = wrapper.get('[data-testid="source-suggestions"]')
    expect(suggestions.findAll('[role="option"]')).toHaveLength(1)
    expect(suggestions.text()).toContain('国家卫生健康委孕期保健指南')
    await suggestions.get('[role="option"]').trigger('mousedown')
    expect(wrapper.get<HTMLInputElement>('[data-testid="source-input"]').element.value).toBe('国家卫生健康委孕期保健指南')
  })

  it('历史来源加载失败时仍允许手工输入，不阻断草稿保存', async () => {
    slotsRequest.mockRejectedValue(new Error('历史来源暂不可用'))
    const wrapper = await mountEditor()
    const input = wrapper.get('[data-testid="source-input"]')

    await input.trigger('focus')
    await flushPromises()
    await input.setValue('手工录入的权威来源')
    await wrapper.get('[data-testid="daily-copy-input"]').setValue('宝宝今天正在继续成长。')
    await wrapper.get('[data-testid="save-draft-button"]').trigger('click')
    await flushPromises()

    expect(createRequest).toHaveBeenCalledWith(expect.objectContaining({ sourceReference: '手工录入的权威来源' }))
    expect(wrapper.find('[data-testid="editor-error"]').exists()).toBe(false)
  })

  it('返回动作保持进入内容列表', async () => {
    const wrapper = await mountEditor()
    await wrapper.get('[data-testid="back-to-list-button"]').trigger('click')
    expect(push).toHaveBeenCalledWith('/contents')
  })

  it('编辑路由 GET 失败后永久锁定表单与写动作且不得误调用 create', async () => {
    route.params.contentId = 'content-loading'
    let rejectLoad!: (reason: Error) => void
    contentRequest.mockReturnValue(new Promise((_, reject) => { rejectLoad = reject }))
    const wrapper = mount(ContentEditorView)

    await nextTick()
    expect(wrapper.get('[data-testid="editor-loading"]').text()).toContain('正在加载内容')
    expect(wrapper.get('[data-testid="content-workflow-status"]').find('.status-tag').exists()).toBe(false)
    expect(wrapper.get('[data-testid="workflow-state-placeholder"]').text()).toBe('加载中')
    expect(wrapper.get('[data-testid="content-workflow-status"]').findAll('.actor-grid dd')[0].text()).toBe('读取中')
    rejectLoad(new Error('内容接口暂不可用'))
    await flushPromises()
    expect(wrapper.get('[data-testid="editor-error"]').text()).toContain('内容接口暂不可用')
    expect(wrapper.find('[data-testid="editor-loading"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="content-workflow-status"]').find('.status-tag').exists()).toBe(false)
    expect(wrapper.get('[data-testid="workflow-state-placeholder"]').text()).toBe('不可用')
    expect(wrapper.get('[data-testid="content-workflow-status"]').findAll('.actor-grid dd')[0].text()).toBe('未知')
    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
    expect(wrapper.get<HTMLInputElement>('[data-testid="source-input"]').element.disabled).toBe(true)
    expect(wrapper.find('[data-testid="save-draft-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="submit-review-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="approve-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="reject-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="publish-button"]').exists()).toBe(false)
    await wrapper.get('[data-testid="daily-copy-input"]').trigger('input')
    expect(createRequest).not.toHaveBeenCalled()
    expect(updateRequest).not.toHaveBeenCalled()
    expect(actionRequest).not.toHaveBeenCalled()
    expect(reviewRequest).not.toHaveBeenCalled()
  })

  it('作者在 DRAFT 可编辑并看到保存与提交，复核者只读且看不到改稿动作', async () => {
    route.params.contentId = 'content-edit'
    contentRequest.mockResolvedValue({
      contentId: 'content-edit', currentPublishedVersionId: null,
      versions: [version({ contentId: 'content-edit', authorActorId: 'editor-1' })],
    })
    const authorView = await mountEditor()

    expect(authorView.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(false)
    expect(authorView.get<HTMLInputElement>('[data-testid="source-input"]').element.disabled).toBe(false)
    expect(authorView.findAllComponents(OpsGlassSelect).map((select) => select.props('disabled'))).toEqual([true, true, true])
    expect(authorView.get('[data-testid="save-draft-button"]')).toBeTruthy()
    expect(authorView.get('[data-testid="submit-review-button"]')).toBeTruthy()
    expect(authorView.find('[data-testid="account-action-hint"]').exists()).toBe(false)
    authorView.unmount()

    setSession('CONTENT_REVIEWER', 'reviewer-1')
    const reviewerView = await mountEditor()
    expect(reviewerView.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
    expect(reviewerView.get<HTMLInputElement>('[data-testid="source-input"]').element.disabled).toBe(true)
    expect(reviewerView.find('[data-testid="save-draft-button"]').exists()).toBe(false)
    expect(reviewerView.find('[data-testid="submit-review-button"]').exists()).toBe(false)
    expect(reviewerView.find('[data-testid="account-action-hint"]').exists()).toBe(false)
  })

  it('IN_REVIEW 只向非作者非提交者的复核账户显示通过与退回，且通过后不自动发布', async () => {
    setSession('CONTENT_REVIEWER', 'reviewer-1')
    route.params.contentId = 'content-review'
    contentRequest.mockResolvedValue({
      contentId: 'content-review', currentPublishedVersionId: null,
      versions: [version({
        contentId: 'content-review', status: 'IN_REVIEW', submittedByActorId: 'editor-1',
      })],
    })
    reviewRequest.mockResolvedValue(version({
      contentId: 'content-review', status: 'APPROVED', submittedByActorId: 'editor-1', reviewerActorId: 'reviewer-1',
    }))
    const wrapper = await mountEditor()

    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
    expect(wrapper.get('[data-testid="approve-button"]')).toBeTruthy()
    expect(wrapper.get('[data-testid="reject-button"]')).toBeTruthy()
    expect(wrapper.find('[data-testid="save-draft-button"]').exists()).toBe(false)
    await wrapper.get('[data-testid="approve-button"]').trigger('click')
    await flushPromises()

    expect(reviewRequest).toHaveBeenCalledWith(expect.objectContaining({ versionId: 'version-1' }), 'APPROVE')
    expect(actionRequest).not.toHaveBeenCalled()
    expect(wrapper.get('[data-testid="editor-success"]').text()).toContain('内容已通过复核')
    expect(wrapper.get('[data-testid="publish-button"]')).toBeTruthy()
  })

  it('APPROVED 只向原复核者或非本人平台管理员显示单独确认发布', async () => {
    route.params.contentId = 'content-approved'
    const approved = version({
      contentId: 'content-approved', status: 'APPROVED', submittedByActorId: 'editor-1', reviewerActorId: 'reviewer-1',
    })
    contentRequest.mockResolvedValue({ contentId: 'content-approved', currentPublishedVersionId: null, versions: [approved] })

    setSession('CONTENT_REVIEWER', 'reviewer-1')
    actionRequest.mockResolvedValue(version({ ...approved, status: 'PUBLISHED' }))
    const originalReviewer = await mountEditor()
    await originalReviewer.get('[data-testid="publish-button"]').trigger('click')
    await flushPromises()
    expect(actionRequest).toHaveBeenCalledWith(expect.objectContaining({ versionId: 'version-1' }), 'publish')
    originalReviewer.unmount()

    actionRequest.mockClear()
    setSession('CONTENT_REVIEWER', 'reviewer-2')
    const otherReviewer = await mountEditor()
    expect(otherReviewer.find('[data-testid="publish-button"]').exists()).toBe(false)
    expect(otherReviewer.find('[data-testid="account-action-hint"]').exists()).toBe(false)
    otherReviewer.unmount()

    setSession('PLATFORM_ADMIN', 'admin-1')
    const administrator = await mountEditor()
    expect(administrator.get('[data-testid="publish-button"]')).toBeTruthy()
  })

  it('PUBLISHED 在可编辑账户下原地载入精确后继草稿并仍进入编辑入口，复核者保持只读', async () => {
    route.params.contentId = 'content-published'
    const published = version({ contentId: 'content-published', versionId: 'version-published', status: 'PUBLISHED', submittedByActorId: 'editor-1', reviewerActorId: 'reviewer-1' })
    contentRequest.mockResolvedValue({ contentId: 'content-published', currentPublishedVersionId: 'version-published', versions: [published] })
    createRevisionRequest.mockResolvedValue(version({ contentId: 'content-published', versionId: 'version-successor', status: 'DRAFT', body: '后继草稿可以继续编辑。' }))
    const editor = await mountEditor()
    await editor.get('[data-testid="create-revision-button"]').trigger('click')
    await flushPromises()

    expect(createRevisionRequest).toHaveBeenCalledWith('content-published', 'version-published')
    expect(push).toHaveBeenLastCalledWith('/contents/content-published/edit')
    expect(editor.get('[data-testid="content-workflow-status"]').find('.status-tag').text()).toContain('草稿')
    expect(editor.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.value).toBe('后继草稿可以继续编辑。')
    expect(editor.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(false)
    await editor.get('[data-testid="daily-copy-input"]').setValue('后继草稿继续调整。')
    await editor.get('[data-testid="save-draft-button"]').trigger('click')
    await flushPromises()
    expect(updateRequest).toHaveBeenCalledWith(expect.objectContaining({ versionId: 'version-successor' }), expect.objectContaining({ body: '后继草稿继续调整。' }))
    editor.unmount()

    setSession('CONTENT_REVIEWER', 'reviewer-2')
    const reviewer = await mountEditor()
    expect(reviewer.find('[data-testid="create-revision-button"]').exists()).toBe(false)
    expect(reviewer.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
  })

  it('创建后继草稿失败时保留已发布版本并显示可读错误', async () => {
    route.params.contentId = 'content-published'
    const published = version({ contentId: 'content-published', versionId: 'version-published', status: 'PUBLISHED', submittedByActorId: 'editor-1', reviewerActorId: 'reviewer-1' })
    contentRequest.mockResolvedValue({ contentId: 'content-published', currentPublishedVersionId: 'version-published', versions: [published] })
    createRevisionRequest.mockRejectedValue(new Error('后继草稿暂时无法创建'))
    const wrapper = await mountEditor()
    await wrapper.get('[data-testid="create-revision-button"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="editor-error"]').text()).toContain('后继草稿暂时无法创建')
    expect(wrapper.get('[data-testid="content-workflow-status"]').find('.status-tag').text()).toContain('已发布')
    expect(wrapper.find('[data-testid="create-revision-button"]').exists()).toBe(true)
  })

  it('REJECTED 版本保持只读且没有修改动作', async () => {
    const status = 'REJECTED' as const
    route.params.contentId = `content-${status.toLowerCase()}`
    contentRequest.mockResolvedValue({
      contentId: route.params.contentId, currentPublishedVersionId: null,
      versions: [version({ contentId: route.params.contentId, status, submittedByActorId: 'editor-1', reviewerActorId: 'reviewer-1' })],
    })
    const wrapper = await mountEditor()

    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
    expect(wrapper.get<HTMLInputElement>('[data-testid="source-input"]').element.disabled).toBe(true)
    expect(wrapper.find('[data-testid="save-draft-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="submit-review-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="approve-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="reject-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="publish-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="account-action-hint"]').exists()).toBe(false)
  })

  it('REJECTED 状态过程明确已提交、复核退回且发布不适用', async () => {
    route.params.contentId = 'content-rejected'
    contentRequest.mockResolvedValue({
      contentId: 'content-rejected', currentPublishedVersionId: null,
      versions: [version({
        contentId: 'content-rejected', status: 'REJECTED', submittedByActorId: 'editor-1', reviewerActorId: 'reviewer-1',
      })],
    })
    const wrapper = await mountEditor()
    const workflow = wrapper.get('[data-testid="content-workflow-status"]')

    expect(workflow.text()).toContain('提交')
    expect(workflow.text()).toContain('editor-1')
    expect(workflow.text()).toContain('复核退回')
    expect(workflow.text()).toContain('reviewer-1')
    expect(workflow.text()).toContain('发布不适用')
    expect(workflow.text()).toContain('无发布动作')
    expect(workflow.text()).not.toContain('等待提交')
    expect(workflow.text()).not.toContain('等待单独确认')
  })

  it('同一账户即使是 PLATFORM_ADMIN 也只能看到禁用的本人复核动作与明确原因', async () => {
    setSession('PLATFORM_ADMIN', 'admin-1')
    route.params.contentId = 'content-self'
    contentRequest.mockResolvedValue({
      contentId: 'content-self', currentPublishedVersionId: null,
      versions: [version({
        contentId: 'content-self', status: 'IN_REVIEW', authorActorId: 'admin-1', submittedByActorId: 'admin-1',
      })],
    })
    const reviewView = await mountEditor()
    const approveButton = reviewView.get<HTMLButtonElement>('[data-testid="approve-button"]')
    const rejectButton = reviewView.get<HTMLButtonElement>('[data-testid="reject-button"]')
    expect(approveButton.element.disabled).toBe(true)
    expect(rejectButton.element.disabled).toBe(true)
    expect(reviewView.get('[data-testid="review-disabled-reason"]').text()).toContain('不能复核本人提交的内容')
    await approveButton.trigger('click')
    await rejectButton.trigger('click')
    expect(reviewRequest).not.toHaveBeenCalled()
    expect(reviewView.find('[data-testid="account-action-hint"]').exists()).toBe(false)
    reviewView.unmount()

    contentRequest.mockResolvedValue({
      contentId: 'content-self', currentPublishedVersionId: null,
      versions: [version({
        contentId: 'content-self', status: 'APPROVED', authorActorId: 'editor-1', submittedByActorId: 'admin-1', reviewerActorId: 'reviewer-1',
      })],
    })
    const publishView = await mountEditor()
    expect(publishView.find('[data-testid="publish-button"]').exists()).toBe(false)
    expect(publishView.find('[data-testid="account-action-hint"]').exists()).toBe(false)
    expect(reviewRequest).not.toHaveBeenCalled()
    expect(actionRequest).not.toHaveBeenCalled()
  })
})
