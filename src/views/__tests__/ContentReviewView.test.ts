import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ContentReviewView from '../ContentReviewView.vue'
import OpsGlassSelect from '../../components/ops/OpsGlassSelect.vue'
import type { ContentVersion, OpsRole } from '../../services/contracts'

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
} = vi.hoisted(() => ({
  route: { query: {} as Record<string, string>, params: { contentId: 'content-1', versionId: 'version-target' } as Record<string, string> },
  push: vi.fn(),
  replace: vi.fn(),
  slotsRequest: vi.fn(),
  contentRequest: vi.fn(),
  createRequest: vi.fn(),
  updateRequest: vi.fn(),
  actionRequest: vi.fn(),
  reviewRequest: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push, replace }) }))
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
    },
  }
})

function version(overrides: Partial<ContentVersion> = {}): ContentVersion {
  return {
    contentId: 'content-1',
    versionId: 'version-target',
    versionNumber: 3,
    title: '目标版本的每日变化',
    summary: null,
    body: '宝宝今天会回应熟悉的声音。',
    targetStageCode: 'PREGNANCY_SECOND_TRIMESTER',
    contentBasis: 'SYNTHETIC_DEMO',
    sourceReference: '合成内容编辑规范',
    sourceReviewDate: '2026-09-01',
    slotCode: 'P20D3_BABY_CHANGE',
    syntheticDisplayLabel: '纯合成演示',
    status: 'IN_REVIEW',
    authorActorId: 'editor-1',
    submittedByActorId: 'editor-1',
    reviewerActorId: null,
    revision: 4,
    updatedAt: '2026-08-13T09:30:00Z',
    ...overrides,
  }
}

function setSession(role: OpsRole, accountId: string) {
  localStorage.setItem('mch-ops-session', JSON.stringify({
    accountId, sessionToken: 'token', role, profileStatus: 'READY', synthetic: true,
  }))
  setActivePinia(createPinia())
}

async function mountReview(items = [
  version({ versionId: 'version-other', body: '错误版本不应出现。' }),
  version(),
]) {
  contentRequest.mockResolvedValue({ contentId: 'content-1', currentPublishedVersionId: null, versions: items })
  const wrapper = mount(ContentReviewView)
  await flushPromises()
  return wrapper
}

describe('内容复核兼容入口', () => {
  beforeEach(() => {
    localStorage.clear()
    setSession('CONTENT_REVIEWER', 'reviewer-1')
    Object.keys(route.query).forEach((key) => delete route.query[key])
    route.params.contentId = 'content-1'
    route.params.versionId = 'version-target'
    push.mockReset()
    replace.mockReset()
    slotsRequest.mockReset().mockResolvedValue({ items: [], summary: {} })
    contentRequest.mockReset()
    createRequest.mockReset()
    updateRequest.mockReset()
    actionRequest.mockReset()
    reviewRequest.mockReset()
  })

  it('复核兼容入口渲染与编辑入口相同的每日变化内容工作页并精确选择 versionId', async () => {
    const wrapper = await mountReview()

    expect(contentRequest).toHaveBeenCalledWith('content-1')
    expect(wrapper.get('[data-testid="content-editor"]')).toBeTruthy()
    expect(wrapper.get('h1').text()).toBe('每日变化内容工作页')
    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.value).toBe('宝宝今天会回应熟悉的声音。')
    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
    expect(wrapper.findAllComponents(OpsGlassSelect).map((select) => select.props('modelValue')))
      .toEqual(['20', '3', 'BABY'])
    expect(wrapper.get('[data-testid="public-home-preview"]').text()).toContain('宝宝今天会回应熟悉的声音。')
    expect(wrapper.text()).not.toContain('错误版本不应出现')
    expect(wrapper.find('[data-testid="stitch-review-canvas"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('内容复核与发布')
    const workflow = wrapper.get('[data-testid="content-workflow-status"]')
    expect(workflow.find('.status-tag').text()).toContain('待复核')
    expect(workflow.findAll('[aria-label="内容状态过程"] > li')).toHaveLength(4)
    expect(workflow.findAll('.actor-grid > div')).toHaveLength(3)
    expect(workflow.find('[data-testid="account-action-hint"]').exists()).toBe(false)
  })

  it('精确 versionId 不存在时显示错误且不静默回退到最新版本', async () => {
    setSession('PLATFORM_ADMIN', 'admin-1')
    const wrapper = await mountReview([version({ versionId: 'version-other', body: '错误版本不应回退显示。' })])

    expect(wrapper.get('[data-testid="editor-error"]').text()).toContain('未找到指定内容版本，请返回内容列表重新选择')
    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.value).toBe('')
    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
    expect(wrapper.get<HTMLInputElement>('[data-testid="source-input"]').element.disabled).toBe(true)
    expect(wrapper.text()).not.toContain('错误版本不应回退显示')
    expect(wrapper.find('[data-testid="approve-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="save-draft-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="submit-review-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="reject-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="publish-button"]').exists()).toBe(false)
    expect(createRequest).not.toHaveBeenCalled()
    expect(updateRequest).not.toHaveBeenCalled()
    expect(actionRequest).not.toHaveBeenCalled()
    expect(reviewRequest).not.toHaveBeenCalled()
  })

  it('平台管理员通过复核兼容路由遇到 GET 失败时也保持通用只读锁定', async () => {
    setSession('PLATFORM_ADMIN', 'admin-1')
    contentRequest.mockRejectedValue(new Error('内容读取失败'))
    const wrapper = mount(ContentReviewView)
    await flushPromises()

    expect(wrapper.get('[data-testid="editor-error"]').text()).toContain('内容读取失败')
    expect(wrapper.get<HTMLInputElement>('[data-testid="daily-copy-input"]').element.disabled).toBe(true)
    expect(wrapper.get<HTMLInputElement>('[data-testid="source-input"]').element.disabled).toBe(true)
    expect(wrapper.find('[data-testid="save-draft-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="submit-review-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="approve-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="reject-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="publish-button"]').exists()).toBe(false)
    expect(createRequest).not.toHaveBeenCalled()
    expect(updateRequest).not.toHaveBeenCalled()
    expect(actionRequest).not.toHaveBeenCalled()
    expect(reviewRequest).not.toHaveBeenCalled()
  })
})
