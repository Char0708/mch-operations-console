<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  CloseCircleIcon,
  Edit1Icon,
  InfoCircleIcon,
  MobileIcon,
  SaveIcon,
  SearchIcon,
  SendIcon,
  TimeIcon,
} from 'tdesign-icons-vue-next'
import OpsButton from '../components/ops/OpsButton.vue'
import OpsGlassSelect from '../components/ops/OpsGlassSelect.vue'
import PublicDailyChangePreview from '../components/ops/PublicDailyChangePreview.vue'
import StatusTag from '../components/StatusTag.vue'
import { opsApi } from '../services/api'
import type { ContentVersion } from '../services/contracts'
import { operationsAccountDisplayId } from '../services/displayIdentifiers'
import { useSessionStore } from '../stores/session'

const DAILY_COPY_LIMIT = 32
const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const existing = ref<ContentVersion | null>(null)
const loading = ref(false)
const working = ref(false)
const targetUnavailable = ref(typeof route.params.contentId === 'string')
const error = ref('')
const success = ref('')
const sourceOpen = ref(false)
const sourceLoading = ref(false)
const sourceHistory = ref<string[]>([])
let sourceHistoryLoaded = false

type SlotAudience = 'BABY' | 'MOM'

const DEFAULT_SLOT_CODE = 'P20D0_BABY_CHANGE'
const SLOT_CODE_PATTERN = /^P(20)D([0-6])_(BABY|MOM)_CHANGE$/

function normalizeSlotCode(value: unknown) {
  return typeof value === 'string' && SLOT_CODE_PATTERN.test(value) ? value : DEFAULT_SLOT_CODE
}

const form = reactive({
  slotCode: normalizeSlotCode(route.query.slot),
  dailyCopy: '',
  sourceReference: '',
  sourceReviewDate: '',
})

const weekOptions = [{ value: '20', label: '孕20周' }]
const dayOptions = Array.from({ length: 7 }, (_, day) => ({ value: String(day), label: `+${day}天` }))
const audienceOptions = [
  { value: 'BABY', label: '宝宝变化' },
  { value: 'MOM', label: '妈妈变化' },
]

function parseSlotCode(slotCode: string) {
  const match = SLOT_CODE_PATTERN.exec(normalizeSlotCode(slotCode))
  return {
    week: match![1],
    day: match![2],
    audience: match![3] as SlotAudience,
  }
}

function updateSlotCode(change: Partial<{ week: string; day: string; audience: SlotAudience }>) {
  const current = parseSlotCode(form.slotCode)
  const next = { ...current, ...change }
  form.slotCode = normalizeSlotCode(`P${next.week}D${next.day}_${next.audience}_CHANGE`)
}

const selectedWeek = computed({
  get: () => parseSlotCode(form.slotCode).week,
  set: (week: string) => updateSlotCode({ week }),
})
const selectedDay = computed({
  get: () => parseSlotCode(form.slotCode).day,
  set: (day: string) => updateSlotCode({ day }),
})
const selectedAudience = computed({
  get: () => parseSlotCode(form.slotCode).audience,
  set: (audience: string) => updateSlotCode({ audience: audience as SlotAudience }),
})

const isEdit = computed(() => typeof route.params.contentId === 'string')
const requestedVersionId = computed(() => typeof route.params.versionId === 'string' ? route.params.versionId : null)
const accountId = computed(() => session.session?.accountId ?? '')
const accountDisplayId = computed(() => session.session?.accountDisplayId
  || operationsAccountDisplayId(accountId.value))
const isSelf = computed(() => Boolean(existing.value) && (
  existing.value!.authorActorId === accountId.value
  || existing.value!.submittedByActorId === accountId.value
))
const canEditDraft = computed(() => !targetUnavailable.value && session.canEdit && (!existing.value || existing.value.status === 'DRAFT') && (
  !existing.value || session.role === 'PLATFORM_ADMIN' || existing.value.authorActorId === accountId.value
))
const canReviewVersion = computed(() => !targetUnavailable.value && existing.value?.status === 'IN_REVIEW' && session.canReview && !isSelf.value)
const canPublishVersion = computed(() => !targetUnavailable.value && existing.value?.status === 'APPROVED' && session.canReview && !isSelf.value && (
  session.role === 'PLATFORM_ADMIN' || existing.value?.reviewerActorId === accountId.value
))
const showReviewActions = computed(() => !targetUnavailable.value && existing.value?.status === 'IN_REVIEW')
const reviewDisabledReason = computed(() => {
  if (!showReviewActions.value || canReviewVersion.value) return ''
  if (isSelf.value) return '当前版本由本账号提交，不能复核本人提交的内容。'
  if (!session.canReview) return '当前账户没有内容复核权限。'
  return '当前账户不能复核此版本。'
})
const canCreateRevision = computed(() => !targetUnavailable.value && existing.value?.status === 'PUBLISHED' && session.canEdit)
const formLocked = computed(() => !canEditDraft.value || loading.value || working.value)
const workflowStatePlaceholder = computed(() => {
  if (!isEdit.value || existing.value) return ''
  return loading.value ? '加载中' : '不可用'
})
const workflowAuthorLabel = computed(() => {
  if (existing.value) return operationsAccountDisplayId(existing.value.authorActorId)
  if (!isEdit.value) return accountDisplayId.value || '尚未创建'
  return loading.value ? '读取中' : '未知'
})
const slotLabel = computed(() => {
  const slot = parseSlotCode(form.slotCode)
  return `孕${slot.week}周+${slot.day}天 / ${slot.audience === 'BABY' ? '宝宝变化' : '妈妈变化'}`
})
const updatedLabel = computed(() => formatUpdatedAt(existing.value?.updatedAt))
const roleLabel = computed(() => {
  if (session.role === 'CONTENT_EDITOR') return '业务运营'
  if (session.role === 'CONTENT_REVIEWER') return '专业复核'
  if (session.role === 'PLATFORM_ADMIN') return '平台管理员'
  return '未识别账户'
})
const workspaceSubtitle = computed(() => {
  if (!existing.value) {
    if (!isEdit.value) return '新建每日变化短文案并保存为草稿。'
    if (loading.value) return '正在读取指定内容版本，完成前保持只读。'
    return '指定内容当前不可用，请返回内容列表重新选择。'
  }
  return {
    DRAFT: '草稿可由有权限的作者或平台管理员继续编辑并提交。',
    IN_REVIEW: '内容已提交，复核账户只做决定，不直接改稿。',
    APPROVED: '复核已通过，仍需单独确认发布。',
    REJECTED: '内容已退回；当前版本保留为只读记录。',
    PUBLISHED: '内容已发布；原版本保持只读，可基于它新建后继草稿。',
  }[existing.value.status]
})
const sourceSuggestions = computed(() => {
  const query = normalize(form.sourceReference)
  return sourceHistory.value
    .filter((source) => !query || normalize(source).includes(query))
    .slice(0, 8)
})

function normalize(value: string) {
  return value.toLocaleLowerCase('zh-CN').replace(/\s+/g, '')
}

function formatUpdatedAt(value?: string) {
  if (!value) return '尚未保存'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function mergeSourceHistory(values: Array<string | null | undefined>) {
  sourceHistory.value = Array.from(new Set([
    ...sourceHistory.value,
    ...values.map((value) => value?.trim()).filter((value): value is string => Boolean(value)),
  ]))
}

async function loadSourceHistory() {
  if (sourceHistoryLoaded) return
  sourceHistoryLoaded = true
  sourceLoading.value = true
  try {
    const result = await opsApi.slots()
    const contentIds = Array.from(new Set(result.items.map((item) => item.contentId).filter((id): id is string => Boolean(id))))
    const contents = await Promise.allSettled(contentIds.map((contentId) => opsApi.content(contentId)))
    mergeSourceHistory(contents.flatMap((result) => result.status === 'fulfilled'
      ? result.value.versions.map((version) => version.sourceReference)
      : []))
  } catch {
    // 历史引用只是快捷选择，失败时始终保留手工输入。
  } finally {
    sourceLoading.value = false
  }
}

function showSourceSuggestions() {
  sourceOpen.value = true
  void loadSourceHistory()
}

function hideSourceSuggestions() {
  window.setTimeout(() => { sourceOpen.value = false }, 90)
}

function selectSource(source: string) {
  form.sourceReference = source
  sourceOpen.value = false
}

function loadVersion(version: ContentVersion) {
  existing.value = version
  targetUnavailable.value = false
  Object.assign(form, {
    slotCode: normalizeSlotCode(version.slotCode ?? form.slotCode),
    dailyCopy: version.body || version.summary || version.title,
    sourceReference: version.sourceReference ?? '',
    sourceReviewDate: version.sourceReviewDate ?? '',
  })
  mergeSourceHistory([version.sourceReference])
}

async function load() {
  if (!isEdit.value) return
  loading.value = true
  targetUnavailable.value = true
  error.value = ''
  try {
    const result = await opsApi.content(String(route.params.contentId))
    const version = requestedVersionId.value
      ? result.versions.find((item) => item.versionId === requestedVersionId.value)
      : result.versions.at(-1)
    if (!version) {
      error.value = '未找到指定内容版本，请返回内容列表重新选择。'
      return
    }
    loadVersion(version)
  } finally {
    loading.value = false
  }
}

function payload() {
  const dailyCopy = form.dailyCopy.trim()
  return {
    title: dailyCopy,
    summary: null,
    body: dailyCopy,
    targetStageCode: 'PREGNANCY_SECOND_TRIMESTER',
    contentBasis: 'SYNTHETIC_DEMO',
    sourceReference: form.sourceReference.trim() || null,
    sourceReviewDate: existing.value ? form.sourceReviewDate || null : null,
    ...(!existing.value ? { slotCode: form.slotCode } : {}),
  }
}

async function save(submit = false) {
  if (!canEditDraft.value) return
  error.value = ''
  success.value = ''
  if (!form.dailyCopy.trim()) {
    error.value = '请填写每日变化文案。'
    return
  }
  if (form.dailyCopy.trim().length > DAILY_COPY_LIMIT) {
    error.value = `每日变化文案不能超过 ${DAILY_COPY_LIMIT} 字。`
    return
  }
  working.value = true
  try {
    const saved = existing.value ? await opsApi.update(existing.value, payload()) : await opsApi.create(payload())
    existing.value = saved
    if (submit) {
      existing.value = await opsApi.action(saved, 'submit')
      success.value = '内容已提交，等待不同运营账户复核。'
    } else {
      success.value = '草稿已保存。'
    }
    if (!isEdit.value) await router.replace(`/contents/${saved.contentId}/edit`)
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '保存失败。'
  } finally {
    working.value = false
  }
}

async function review(decision: 'APPROVE' | 'REJECT_REVISION_REQUIRED') {
  if (!existing.value || !canReviewVersion.value) return
  working.value = true
  error.value = ''
  success.value = ''
  try {
    existing.value = await opsApi.review(existing.value, decision)
    success.value = decision === 'APPROVE'
      ? '内容已通过复核，仍需单独确认发布。'
      : '内容已退回修改；当前版本保持只读。'
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '复核操作失败。'
  } finally {
    working.value = false
  }
}

async function publish() {
  if (!existing.value || !canPublishVersion.value) return
  working.value = true
  error.value = ''
  success.value = ''
  try {
    existing.value = await opsApi.action(existing.value, 'publish')
    success.value = '内容已发布。'
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '发布失败。'
  } finally {
    working.value = false
  }
}

async function createRevision() {
  if (!existing.value || !canCreateRevision.value) return
  working.value = true
  error.value = ''
  success.value = ''
  try {
    const successor = await opsApi.createRevision(existing.value.contentId, existing.value.versionId)
    loadVersion(successor)
    success.value = '已创建后继草稿，正在进入编辑页。'
    await router.push(`/contents/${successor.contentId}/edit`)
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '后继草稿创建失败，请稍后重试。'
  } finally {
    working.value = false
  }
}

onMounted(() => load().catch((reason) => {
  targetUnavailable.value = true
  error.value = reason instanceof Error ? reason.message : '内容加载失败。'
}))
</script>

<template>
  <section class="content-editor" data-testid="content-editor">
    <header class="editor-workspace-header depth-card" data-testid="editor-command-bar">
      <div class="hero-copy">
        <nav class="breadcrumb" aria-label="当前位置">
          <span>内容管理</span><b>/</b><span>怀孕</span><b>/</b><span>每日变化</span><b>/</b><strong>{{ slotLabel }}</strong>
        </nav>
        <div class="title-row" data-testid="editor-workspace-header">
          <p class="eyebrow">每日变化内容</p>
          <h1>每日变化内容工作页</h1>
          <p>{{ workspaceSubtitle }}</p>
        </div>
      </div>
      <section class="workflow-card workflow-card--compact" data-testid="content-workflow-status">
        <div class="section-heading compact-heading">
          <div><span>WORKFLOW STATUS</span><h2>状态过程与账户权限</h2></div>
          <status-tag v-if="!workflowStatePlaceholder" :status="existing?.status ?? 'DRAFT'" />
          <span v-else class="workflow-state-placeholder" data-testid="workflow-state-placeholder">{{ workflowStatePlaceholder }}</span>
        </div>
        <div class="workflow-body">
          <div class="account-summary">
            <span>当前账户</span>
            <b>{{ roleLabel }} · {{ accountDisplayId || '未知账户' }}</b>
          </div>
          <ol class="workflow-timeline" aria-label="内容状态过程">
            <li :class="{ active: (!isEdit && !existing) || existing?.status === 'DRAFT', complete: Boolean(existing && existing.status !== 'DRAFT') }">
              <span></span><div><b>草稿</b><small>撰写 32 字每日变化文案</small></div>
            </li>
            <li :class="{ active: existing?.status === 'IN_REVIEW', complete: ['APPROVED', 'REJECTED', 'PUBLISHED'].includes(existing?.status ?? '') }">
              <span></span><div><b>提交</b><small>{{ operationsAccountDisplayId(existing?.submittedByActorId) || '等待提交' }}</small></div>
            </li>
            <li :class="{ active: existing?.status === 'APPROVED', complete: existing?.status === 'PUBLISHED', returned: existing?.status === 'REJECTED' }">
              <span></span><div><b>{{ existing?.status === 'REJECTED' ? '复核退回' : '复核' }}</b><small>{{ operationsAccountDisplayId(existing?.reviewerActorId) || '等待异人复核' }}</small></div>
            </li>
            <li :class="{ active: existing?.status === 'PUBLISHED' }">
              <span></span><div><b>{{ existing?.status === 'REJECTED' ? '发布不适用' : '发布' }}</b><small>{{ existing?.status === 'REJECTED' ? '当前退回版本无发布动作' : existing?.status === 'PUBLISHED' ? '版本已发布' : '等待单独确认' }}</small></div>
            </li>
          </ol>
          <dl class="actor-grid">
            <div><dt>作者</dt><dd>{{ workflowAuthorLabel }}</dd></div>
            <div><dt>提交者</dt><dd>{{ operationsAccountDisplayId(existing?.submittedByActorId) || '暂无' }}</dd></div>
            <div><dt>复核者</dt><dd>{{ operationsAccountDisplayId(existing?.reviewerActorId) || '暂无' }}</dd></div>
          </dl>
        </div>
      </section>
    </header>

    <div v-if="loading" class="state-banner loading-banner depth-card" data-testid="editor-loading"><time-icon />正在加载内容…</div>
    <div v-if="error" class="state-banner error-banner depth-card" data-testid="editor-error"><info-circle-icon />{{ error }}</div>
    <div v-if="success" class="state-banner success-banner depth-card" data-testid="editor-success"><check-circle-icon />{{ success }}</div>

    <div class="editor-layout">
      <main class="editor-main" data-testid="editor-form-rail">
        <section class="glass-card form-card depth-card">
          <div class="section-heading">
            <div><span>内容信息</span><h2>槽位与每日变化文案</h2></div>
            <small>与群众端首页宝宝/妈妈变化行对应</small>
          </div>
          <div class="inline-metadata" data-testid="content-metadata">
            <div>
              <span>当前状态</span>
              <status-tag v-if="!workflowStatePlaceholder" :status="existing?.status ?? 'DRAFT'" />
              <b v-else class="workflow-state-placeholder">{{ workflowStatePlaceholder }}</b>
            </div>
            <div><span>更新时间</span><b>{{ updatedLabel }}</b></div>
            <div><span>内容目标</span><b>怀孕 · 每日变化</b></div>
          </div>
          <div class="form-grid aligned-controls">
            <div class="field slot-fieldset" role="group" aria-labelledby="slot-field-label">
              <span id="slot-field-label">内容槽位</span>
              <div class="slot-cascade">
                <ops-glass-select
                  v-model="selectedWeek"
                  data-testid="slot-week-select"
                  label="孕周"
                  :options="weekOptions"
                  :disabled="Boolean(existing) || formLocked"
                />
                <ops-glass-select
                  v-model="selectedDay"
                  data-testid="slot-day-select"
                  label="孕天"
                  :options="dayOptions"
                  :disabled="Boolean(existing) || formLocked"
                />
                <ops-glass-select
                  v-model="selectedAudience"
                  data-testid="slot-audience-select"
                  label="变化对象"
                  :options="audienceOptions"
                  :disabled="Boolean(existing) || formLocked"
                />
              </div>
              <small>{{ existing ? '编辑既有内容时三级槽位保持锁定' : '按孕周、孕天、宝宝或妈妈逐级定位真实槽位' }}</small>
            </div>
            <label class="field" data-testid="content-body-section">
              <span>每日变化文案 <i>*</i></span>
              <input
                v-model="form.dailyCopy"
                data-testid="daily-copy-input"
                :maxlength="DAILY_COPY_LIMIT"
                :disabled="formLocked"
                placeholder="例如：宝宝开始对熟悉的声音做出反应"
              />
              <small>{{ form.dailyCopy.length }}/{{ DAILY_COPY_LIMIT }} · 群众端最多显示两行</small>
            </label>
          </div>
          <div class="editor-tip"><info-circle-icon />当前只编辑群众端首页变化行的一段短文案；标题与摘要不在群众端单独展示。</div>
        </section>

        <section class="glass-card form-card depth-card" data-testid="content-source-section">
          <div class="section-heading">
            <div><span>内容依据</span><h2>来源信息</h2></div>
            <small>输入关键词可从既有引用中快捷选择</small>
          </div>
          <div class="source-field-wrap">
            <label class="field">
              <span>来源说明</span>
              <span class="source-combobox">
                <search-icon class="source-search-icon" />
                <input
                  v-model="form.sourceReference"
                  data-testid="source-input"
                  role="combobox"
                  aria-autocomplete="list"
                  :aria-expanded="sourceOpen"
                  aria-controls="source-suggestion-list"
                  :disabled="formLocked"
                  placeholder="输入政策、指南、标准、论文或链接名称"
                  @focus="showSourceSuggestions"
                  @input="sourceOpen = true"
                  @blur="hideSourceSuggestions"
                  @keydown.esc="sourceOpen = false"
                />
                <span
                  v-if="sourceOpen"
                  id="source-suggestion-list"
                  class="source-suggestions"
                  data-testid="source-suggestions"
                  role="listbox"
                >
                  <span v-if="sourceLoading" class="source-option source-option--empty">正在读取既有引用…</span>
                  <button
                    v-for="source in sourceSuggestions"
                    v-else
                    :key="source"
                    type="button"
                    class="source-option"
                    role="option"
                    @mousedown.prevent="selectSource(source)"
                  >{{ source }}</button>
                  <span v-if="!sourceLoading && sourceSuggestions.length === 0" class="source-option source-option--empty">暂无匹配的历史引用，可继续手工输入</span>
                </span>
              </span>
              <small>当前检索本轮 14 个内容槽位的既有引用；完整权威信源库将在后续阶段单独确认。</small>
            </label>
          </div>
        </section>

        <section class="glass-card editor-action-card depth-card" data-testid="editor-action-bar">
          <div class="action-card-copy">
            <span>页面操作</span>
            <h2>完成当前内容处理</h2>
            <small>可用动作随内容状态与当前账户自动变化</small>
          </div>
          <div class="editor-action-controls">
            <div class="editor-action-buttons">
              <ops-button variant="outline" tone="brand" data-testid="back-to-list-button" @click="router.push('/contents')">
                <template #icon><arrow-left-icon /></template>返回列表
              </ops-button>
              <ops-button v-if="canEditDraft" variant="outline" tone="brand" data-testid="save-draft-button" :disabled="formLocked" @click="save(false)">
                <template #icon><save-icon /></template>{{ working ? '保存中…' : '保存草稿' }}
              </ops-button>
              <ops-button v-if="canEditDraft" variant="solid" tone="brand" data-testid="submit-review-button" :disabled="formLocked" @click="save(true)">
                <template #icon><send-icon /></template>提交复核
              </ops-button>
              <ops-button v-if="showReviewActions" variant="outline" tone="brand" data-testid="reject-button" :disabled="working || !canReviewVersion" :aria-describedby="reviewDisabledReason ? 'review-disabled-reason' : undefined" @click="review('REJECT_REVISION_REQUIRED')">
                <template #icon><close-circle-icon /></template>退回修改
              </ops-button>
              <ops-button v-if="showReviewActions" variant="solid" tone="brand" data-testid="approve-button" :disabled="working || !canReviewVersion" :aria-describedby="reviewDisabledReason ? 'review-disabled-reason' : undefined" @click="review('APPROVE')">
                <template #icon><check-circle-icon /></template>通过复核
              </ops-button>
              <ops-button v-if="canPublishVersion" variant="solid" tone="brand" data-testid="publish-button" :disabled="working" @click="publish">
                <template #icon><send-icon /></template>确认发布
              </ops-button>
              <ops-button v-if="canCreateRevision" variant="solid" tone="brand" data-testid="create-revision-button" :disabled="working" @click="createRevision">
                <template #icon><edit1-icon /></template>{{ working ? '创建中…' : '编辑新版本' }}
              </ops-button>
            </div>
            <p v-if="reviewDisabledReason" id="review-disabled-reason" class="review-disabled-reason" data-testid="review-disabled-reason">
              <info-circle-icon />{{ reviewDisabledReason }}
            </p>
          </div>
        </section>
      </main>

      <aside class="editor-side" data-testid="editor-preview-rail">
        <section class="glass-card preview-card depth-card" data-testid="content-preview">
          <div class="section-heading compact-heading">
            <div><span>LIVE PREVIEW</span><h2><mobile-icon />群众端真实位置预览</h2></div>
            <small>随编辑实时更新</small>
          </div>
          <div class="preview-body">
            <public-daily-change-preview :slot-code="form.slotCode" :daily-copy="form.dailyCopy" />
          </div>
        </section>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.content-editor {
  width: 100%;
  min-width: 0;
  color: #33282d;
  font-family: Inter, "PingFang SC", "Microsoft YaHei", sans-serif;
}

.depth-card {
  border: 1px solid rgba(255, 255, 255, .94);
  background:
    linear-gradient(145deg, rgba(255, 255, 255, .84), rgba(255, 249, 251, .72));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .98),
    inset 0 -1px 0 rgba(147, 32, 58, .05),
    0 18px 40px rgba(87, 61, 73, .1),
    0 4px 12px rgba(87, 61, 73, .06);
  backdrop-filter: blur(22px) saturate(138%);
}

.editor-workspace-header {
  display: grid;
  grid-template-columns: minmax(250px, .72fr) minmax(560px, 1.28fr);
  align-items: stretch;
  gap: 18px;
  padding: 19px 22px;
  border-radius: 17px;
}

.hero-copy { min-width: 0; align-self: center; }
.breadcrumb { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; color: #8d7a82; font-size: 12px; }
.breadcrumb b { color: #c9bbc0; font-weight: 400; }
.breadcrumb strong { color: #93203a; }
.title-row { margin-top: 11px; }
.eyebrow { margin: 0 0 5px; color: #93203a; font-size: 11px; font-weight: 750; letter-spacing: .08em; }
.title-row h1 { margin: 0; color: #2f2529; font-size: clamp(24px, 2vw, 32px); font-weight: 720; line-height: 1.25; letter-spacing: -.02em; }
.title-row p:last-child { margin: 6px 0 0; color: #77666d; font-size: 13px; line-height: 1.6; }

.state-banner { min-height: 46px; display: flex; align-items: center; gap: 8px; margin-top: 13px; padding: 0 15px; border-radius: 13px; font-size: 13px; font-weight: 650; }
.state-banner :deep(svg) { width: 16px; height: 16px; }
.loading-banner { color: #745e66; }
.error-banner { background: rgba(255, 239, 241, .88); color: #a3213b; }
.success-banner { background: rgba(235, 249, 241, .88); color: #357d5c; }

.editor-layout { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 360px); align-items: start; gap: 18px; margin-top: 18px; }
.editor-main, .editor-side { min-width: 0; display: grid; gap: 16px; }
.editor-side { position: sticky; top: 90px; }
.glass-card { min-width: 0; overflow: visible; border-radius: 17px; }
.form-card, .preview-card { padding: 0; }

.section-heading { min-height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 13px 17px; border-bottom: 1px solid rgba(225, 211, 215, .72); }
.section-heading span { display: block; margin-bottom: 3px; color: #9b7f88; font-size: 10px; font-weight: 750; letter-spacing: .09em; }
.section-heading h2 { margin: 0; color: #352b2f; font-size: 17px; font-weight: 700; }
.section-heading h2 :deep(svg) { width: 17px; margin-right: 7px; vertical-align: -3px; color: #93203a; }
.section-heading > small { color: #8f7a82; font-size: 11px; line-height: 1.5; text-align: right; }

.inline-metadata { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-bottom: 1px solid rgba(225, 211, 215, .68); background: rgba(255, 249, 250, .46); }
.inline-metadata > div { min-width: 0; min-height: 62px; display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 11px 17px; border-right: 1px solid rgba(225, 211, 215, .62); }
.inline-metadata > div:last-child { border-right: 0; }
.inline-metadata span:first-child { color: #927c84; font-size: 10px; }
.inline-metadata b { overflow: hidden; color: #493b41; font-size: 13px; white-space: nowrap; text-overflow: ellipsis; }
.inline-metadata :deep(.status-tag) { align-self: flex-start; }

.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; padding: 18px; }
.field { position: relative; min-width: 0; display: grid; align-content: start; gap: 8px; color: #5f4f55; font-size: 13px; font-weight: 680; }
.field > span:first-child { min-height: 18px; line-height: 18px; }
.field > span i { color: #93203a; font-style: normal; }
.field input {
  width: 100%;
  min-width: 0;
  min-height: 42px;
  padding: 0 13px;
  border: 1px solid rgba(218, 194, 202, .82);
  border-radius: 10px;
  outline: 0;
  background: rgba(255, 255, 255, .72);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .94), 0 7px 18px rgba(81, 59, 74, .07);
  backdrop-filter: blur(18px) saturate(135%);
  color: #34272a;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  transition: border-color .2s ease, background .2s ease, box-shadow .2s ease, transform .2s ease;
}
.field input:hover { border-color: rgba(147, 32, 58, .45); background: rgba(255, 255, 255, .86); box-shadow: inset 0 1px 0 #fff, 0 10px 22px rgba(147, 32, 58, .11); transform: translateY(-1px); }
.field input:focus { border-color: #93203a; background: rgba(255, 255, 255, .92); box-shadow: inset 0 1px 0 #fff, 0 8px 22px rgba(147, 32, 58, .1), 0 0 0 3px rgba(147, 32, 58, .12); transform: none; }
.field input:disabled { border-color: rgba(218, 194, 202, .58); background: rgba(244, 239, 241, .62); box-shadow: none; color: #8c7c82; cursor: not-allowed; transform: none; }
.field > small { min-height: 17px; color: #8f7b83; font-size: 11px; font-weight: 500; line-height: 1.5; }
.aligned-controls > .field { grid-template-rows: 18px 42px minmax(17px, auto); }
.aligned-controls :deep(.ops-glass-select),
.aligned-controls :deep(.t-input) { height: 42px; }
.slot-cascade { min-width: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.slot-cascade > * { min-width: 0; }

.editor-tip { min-height: 46px; display: flex; align-items: center; gap: 8px; margin: 0 18px 18px; padding: 0 13px; border-left: 3px solid rgba(147, 32, 58, .58); border-radius: 0 10px 10px 0; background: rgba(147, 32, 58, .045); color: #735f67; font-size: 12px; line-height: 1.55; }
.editor-tip :deep(svg) { flex: 0 0 auto; color: #93203a; }

.source-field-wrap { padding: 18px; }
.source-combobox { position: relative; display: block; }
.source-combobox input { padding-left: 42px; }
.source-search-icon { position: absolute; z-index: 2; top: 12px; left: 14px; width: 18px; height: 18px; color: #907680; pointer-events: none; }
.source-suggestions { position: absolute; z-index: 20; top: calc(100% + 7px); right: 0; left: 0; display: grid; max-height: 260px; overflow-y: auto; padding: 7px; border: 1px solid rgba(255, 255, 255, .82); border-radius: 13px; background: rgba(255, 250, 252, .88); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .98), 0 20px 44px rgba(72, 45, 60, .22); backdrop-filter: blur(24px) saturate(150%); }
.source-option { width: 100%; min-height: 40px; padding: 9px 11px; border: 0; border-radius: 9px; background: transparent; color: #49353d; font: inherit; font-size: 13px; line-height: 1.5; text-align: left; cursor: pointer; transition: background .18s ease, color .18s ease, transform .18s ease; }
.source-option:hover, .source-option:focus-visible { outline: 0; background: rgba(147, 32, 58, .11); color: #93203a; transform: translateX(2px); }
.source-option--empty { display: flex; align-items: center; color: #8f7b83; cursor: default; }

.editor-action-card { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 18px; padding: 15px 17px; overflow: hidden; }
.action-card-copy { min-width: 0; }
.action-card-copy span { display: block; margin-bottom: 3px; color: #9b7f88; font-size: 10px; font-weight: 750; letter-spacing: .09em; }
.action-card-copy h2 { margin: 0; color: #352b2f; font-size: 17px; font-weight: 700; }
.action-card-copy small { display: block; margin-top: 5px; color: #8f7a82; font-size: 11px; line-height: 1.5; }
.editor-action-controls { min-width: 0; display: grid; justify-items: end; gap: 8px; }
.editor-action-buttons { min-width: 0; display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 9px; }
.editor-action-buttons :deep(.ops-button) { min-height: 42px; }
.editor-action-buttons :deep(.ops-button:disabled),
.editor-action-buttons :deep(.ops-button:disabled:hover) { border-color: rgba(139, 128, 133, .48); background: rgba(235, 231, 233, .82); color: #8c8387; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .92); opacity: 1; cursor: not-allowed; transform: none; }
.editor-action-buttons :deep(.ops-button:disabled::before) { display: none; }
.review-disabled-reason { max-width: 440px; display: flex; align-items: center; gap: 7px; margin: 0; padding: 7px 10px; border: 1px solid rgba(139, 128, 133, .25); border-radius: 8px; background: rgba(239, 236, 237, .68); color: #71666b; font-size: 12px; line-height: 1.45; text-align: left; }
.review-disabled-reason svg { flex: 0 0 auto; width: 15px; height: 15px; }

.compact-heading { min-height: 60px; }
.workflow-card { min-width: 0; overflow: hidden; }
.workflow-card--compact { border: 1px solid rgba(218, 194, 202, .58); border-radius: 14px; background: rgba(255, 250, 252, .62); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .94), 0 10px 24px rgba(87, 61, 73, .07); }
.workflow-card--compact .section-heading { min-height: 42px; padding: 6px 10px; }
.workflow-card--compact .section-heading h2 { font-size: 15px; }
.workflow-state-placeholder { display: inline-flex; align-items: center; width: fit-content; min-height: 24px; padding: 3px 9px; border-radius: 999px; background: rgba(117, 94, 102, .11); color: #69545c; font-size: 11px; font-weight: 700; }
.workflow-body { display: grid; grid-template-columns: minmax(170px, .55fr) minmax(0, 1.45fr); grid-template-areas: "account timeline" "actors actors"; gap: 6px 9px; padding: 7px 10px 9px; }
.account-summary { grid-area: account; min-width: 0; display: grid; align-content: center; gap: 2px; padding: 6px 8px; border-radius: 9px; background: rgba(147, 32, 58, .055); }
.account-summary span { color: #927c84; font-size: 10px; }
.account-summary b { overflow-wrap: anywhere; color: #493b41; font-size: 11px; line-height: 1.3; }
.workflow-timeline { grid-area: timeline; min-width: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 0; padding: 0; list-style: none; }
.workflow-timeline li { position: relative; min-width: 0; min-height: 38px; display: grid; grid-template-columns: 12px minmax(0, 1fr); gap: 6px; padding-right: 7px; }
.workflow-timeline li:not(:last-child)::after { content: ""; position: absolute; z-index: 0; top: 5px; right: -1px; left: 6px; height: 1px; background: #ded3d7; }
.workflow-timeline li > span { z-index: 1; width: 11px; height: 11px; border: 2px solid #cfc2c7; border-radius: 50%; background: #fff; }
.workflow-timeline li > div { z-index: 1; min-width: 0; }
.workflow-timeline li.complete > span { border-color: #6f9d82; background: #6f9d82; }
.workflow-timeline li.active > span { border-color: #93203a; background: #f3cbd5; }
.workflow-timeline li.returned > span { border-color: #a65a67; background: #f4dde2; }
.workflow-timeline b, .workflow-timeline small { display: block; }
.workflow-timeline b { color: #4d3e44; font-size: 11px; }
.workflow-timeline small { margin-top: 1px; overflow-wrap: anywhere; color: #958087; font-size: 9px; line-height: 1.3; }
.actor-grid { grid-area: actors; min-width: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; margin: 0; }
.actor-grid div { min-width: 0; padding: 6px 7px; border-radius: 8px; background: rgba(245, 240, 242, .72); }
.actor-grid dt { margin-bottom: 1px; color: #9b858d; font-size: 9px; }
.actor-grid dd { margin: 0; overflow-wrap: anywhere; color: #59484f; font-size: 9px; font-weight: 650; line-height: 1.3; }
.preview-card { overflow: hidden; }
.preview-body { display: flex; justify-content: center; padding: 16px 17px 18px; }

@media (max-width: 1180px) {
  .editor-workspace-header { grid-template-columns: minmax(0, 1fr); }
  .editor-layout { grid-template-columns: minmax(0, 1fr) minmax(280px, 330px); }
}

@media (max-width: 940px) {
  .editor-layout { grid-template-columns: minmax(0, 1fr); }
  .editor-side { position: static; }
}

@media (max-width: 680px) {
  .editor-workspace-header { padding: 17px; border-radius: 14px; }
  .title-row h1 { font-size: 23px; }
  .workflow-body { grid-template-columns: minmax(0, 1fr); grid-template-areas: "account" "timeline" "actors"; }
  .workflow-timeline { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .workflow-timeline li::after { display: none; }
  .inline-metadata { grid-template-columns: minmax(0, 1fr); }
  .inline-metadata > div { border-right: 0; border-bottom: 1px solid rgba(225, 211, 215, .62); }
  .inline-metadata > div:last-child { border-bottom: 0; }
  .form-grid { grid-template-columns: minmax(0, 1fr); padding: 15px; }
  .section-heading { align-items: flex-start; padding-inline: 15px; }
  .section-heading > small { max-width: 48%; white-space: normal; }
  .source-field-wrap { padding: 15px; }
  .editor-tip { margin: 0 15px 15px; }
  .editor-action-card { grid-template-columns: minmax(0, 1fr); }
  .editor-action-controls { width: 100%; justify-items: stretch; }
  .editor-action-buttons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); justify-content: stretch; }
  .editor-action-buttons :deep(.ops-button:first-child) { grid-column: 1 / -1; }
}

@media (max-width: 430px) {
  .workflow-timeline,
  .actor-grid,
  .editor-action-buttons { grid-template-columns: minmax(0, 1fr); }
  .editor-action-buttons :deep(.ops-button:first-child) { grid-column: auto; }
  .section-heading { display: grid; }
  .section-heading > small { max-width: none; text-align: left; }
}

@media (prefers-reduced-motion: reduce) {
  .field input,
  .source-option { transition: none; }
  .field input:hover,
  .source-option:hover { transform: none; }
}
</style>
