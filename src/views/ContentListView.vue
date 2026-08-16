<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AddIcon, ChartIcon, Edit1Icon } from 'tdesign-icons-vue-next'
import OpsButton from '../components/ops/OpsButton.vue'
import OpsCheckbox from '../components/ops/OpsCheckbox.vue'
import OpsGlassSelect from '../components/ops/OpsGlassSelect.vue'
import OpsSearchField from '../components/ops/OpsSearchField.vue'
import StatusTag from '../components/StatusTag.vue'
import { opsApi } from '../services/api'
import type { ContentSlot, SlotSummary } from '../services/contracts'
import { useSessionStore } from '../stores/session'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const slots = ref<ContentSlot[]>([])
const summary = ref<SlotSummary | null>(null)
const status = ref(typeof route.query.status === 'string' ? route.query.status : '')
const missingOnly = ref(route.query.missing === 'true')
const search = ref('')
const loading = ref(false)
const week = ref('W20')
const creatingRevision = ref(false)
const revisionError = ref('')

const weekOptions = [{ label: '孕20周', value: 'W20' }]
const statusOptions = [
  { label: '全部状态', value: '' },
  { label: '草稿', value: 'DRAFT' },
  { label: '待处理', value: 'PENDING' },
  { label: '待复核', value: 'IN_REVIEW' },
  { label: '待发布', value: 'APPROVED' },
  { label: '已发布', value: 'PUBLISHED' },
]

const rows = computed(() => Array.from({ length: 7 }, (_, day) => ({
  day,
  baby: slots.value.find((item) => item.dayOffset === day && item.contentTypeCode === 'BABY_CHANGE'),
  mom: slots.value.find((item) => item.dayOffset === day && item.contentTypeCode === 'MOM_CHANGE'),
})).filter((row) => {
  const items = [row.baby, row.mom].filter(Boolean) as ContentSlot[]
  if (status.value === 'PENDING' && !items.some((item) => item.status === 'IN_REVIEW' || item.status === 'APPROVED')) return false
  if (status.value && status.value !== 'PENDING' && !items.some((item) => item.status === status.value)) return false
  if (missingOnly.value && !items.some((item) => !item.contentId)) return false
  if (search.value && !items.some((item) => item.title?.includes(search.value) || item.slotCode.includes(search.value))) return false
  return true
}))

async function load() {
  loading.value = true
  try {
    const result = await opsApi.slots()
    slots.value = result.items
    summary.value = result.summary
  } finally {
    loading.value = false
  }
}

async function act(slot: ContentSlot) {
  if (!slot.contentId) router.push({ name: 'content-create', query: { slot: slot.slotCode } })
  else if (slot.status === 'IN_REVIEW' && session.canReview) router.push(`/reviews/${slot.contentId}/${slot.versionId}`)
  else if (slot.status === 'PUBLISHED') {
    if (!session.canEdit) {
      router.push(`/reviews/${slot.contentId}/${slot.versionId}`)
      return
    }
    if (!slot.versionId || creatingRevision.value) return
    revisionError.value = ''
    creatingRevision.value = true
    try {
      const successor = await opsApi.createRevision(slot.contentId, slot.versionId)
      await router.push(`/contents/${successor.contentId}/edit`)
    } catch (reason) {
      revisionError.value = reason instanceof Error ? reason.message : '后继草稿创建失败，请稍后重试。'
    } finally {
      creatingRevision.value = false
    }
  }
  else router.push(`/contents/${slot.contentId}/edit`)
}

function actionLabel(slot?: ContentSlot) {
  if (!slot?.contentId) return '新建'
  if (slot.status === 'IN_REVIEW' && session.canReview) return '复核'
  if (slot.status === 'PUBLISHED') return session.canEdit ? '编辑' : '查看'
  return '编辑'
}

function latestUpdate(row: { baby?: ContentSlot; mom?: ContentSlot }) {
  return row.baby?.updatedAt?.slice(0, 10) ?? row.mom?.updatedAt?.slice(0, 10) ?? '—'
}

function applySummaryFilter(filter: 'DRAFT' | 'PENDING' | 'MISSING') {
  if (filter === 'MISSING') {
    const nextMissing = !missingOnly.value || Boolean(status.value)
    status.value = ''
    missingOnly.value = nextMissing
  } else {
    const nextStatus = status.value === filter && !missingOnly.value ? '' : filter
    status.value = nextStatus
    missingOnly.value = false
  }

  const query: Record<string, string> = {}
  if (status.value) query.status = status.value
  if (missingOnly.value) query.missing = 'true'
  void router.replace({ path: '/contents', query })
}

function startTitleScroll(event: MouseEvent) {
  const viewport = event.currentTarget as HTMLElement
  const title = viewport.querySelector<HTMLElement>('.slot-title')
  if (!title || title.scrollWidth <= viewport.clientWidth) return
  const endPadding = 8
  title.style.setProperty('--slot-title-shift', `${viewport.clientWidth - title.scrollWidth - endPadding}px`)
  title.style.setProperty('--slot-title-duration', '1.3s')
  viewport.classList.add('is-scrolling')
}

function stopTitleScroll(event: MouseEvent) {
  const viewport = event.currentTarget as HTMLElement
  viewport.classList.remove('is-scrolling')
}

onMounted(load)
</script>

<template>
  <section class="daily-content-list" data-testid="daily-content-list">
    <header class="page-header" data-testid="content-list-header" aria-labelledby="daily-content-title">
      <div class="content-heading">
        <p class="content-breadcrumb"><span>内容管理</span><i>/</i><span>怀孕</span><i>/</i><strong>每日变化</strong></p>
        <h1 id="daily-content-title">每日变化内容管理</h1>
        <p>按孕周日维护宝宝变化与妈妈变化，当前固定为孕20周的 14 个内容槽位。</p>
      </div>
      <ops-button
        v-if="session.canEdit"
        class="create-button"
        variant="solid"
        data-testid="create-content-button"
        @click="router.push('/contents/new')"
      >
        <template #icon><add-icon /></template>
        新建内容
      </ops-button>
    </header>

    <section class="filter-panel depth-card" data-testid="content-list-filters" aria-label="内容筛选">
        <label class="filter-field week-field">
          <span>孕周</span>
          <ops-glass-select v-model="week" label="孕周" :options="weekOptions" data-testid="pregnancy-week-filter" data-current-label="孕20周" />
        </label>
        <label class="filter-field">
          <span>状态</span>
          <ops-glass-select v-model="status" label="状态" :options="statusOptions" data-testid="content-status-filter" />
        </label>
        <label class="filter-field search-field">
          <span>标题或槽位</span>
          <ops-search-field
            v-model="search"
            class="list-search"
            aria-label="搜索内容标题或槽位"
            label="搜索内容标题或槽位"
            placeholder="搜索内容"
            input-data-testid="content-search-filter"
            data-testid="content-search-control"
          />
        </label>
        <ops-checkbox
          v-model="missingOnly"
          class="missing-filter"
          label="仅显示缺失"
          input-data-testid="missing-only-filter"
          data-testid="missing-checkbox"
        />
    </section>

    <dl class="summary-strip depth-card" aria-label="内容统计概览" data-testid="content-list-summary">
      <div class="summary-item total"><dt>总槽位</dt><dd>{{ summary?.totalSlots ?? 14 }}</dd></div>
      <div class="summary-item published"><dt>已发布</dt><dd>{{ summary?.publishedCount ?? 0 }}</dd></div>
      <div class="summary-item draft" :class="{ active: status === 'DRAFT' && !missingOnly }">
        <dt>草稿</dt><dd>{{ summary?.draftCount ?? 0 }}</dd>
        <button type="button" data-testid="summary-draft-filter" :class="{ active: status === 'DRAFT' && !missingOnly }" :aria-pressed="status === 'DRAFT' && !missingOnly" aria-label="筛选草稿内容" @click="applySummaryFilter('DRAFT')"></button>
      </div>
      <div class="summary-item pending" :class="{ active: status === 'PENDING' && !missingOnly }">
        <dt>待处理</dt><dd>{{ (summary?.inReviewCount ?? 0) + (summary?.approvedCount ?? 0) }}</dd>
        <button type="button" data-testid="summary-pending-filter" :class="{ active: status === 'PENDING' && !missingOnly }" :aria-pressed="status === 'PENDING' && !missingOnly" aria-label="筛选待处理内容" @click="applySummaryFilter('PENDING')"></button>
      </div>
      <div class="summary-item missing" :class="{ active: missingOnly }">
        <dt>缺失</dt><dd>{{ summary?.missingCount ?? 14 }}</dd>
        <button type="button" data-testid="summary-missing-filter" :class="{ active: missingOnly }" :aria-pressed="missingOnly" aria-label="筛选缺失内容" @click="applySummaryFilter('MISSING')"></button>
      </div>
    </dl>

    <section class="table-card depth-card" data-testid="content-list-table" aria-label="每日变化内容槽位">
      <header class="table-heading">
        <div><h2>内容槽位</h2><p>当前显示 {{ rows.length }} 个孕周日 · 每日包含宝宝、妈妈两个内容位</p></div>
        <span>孕20周</span>
      </header>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>孕周日</th><th>宝宝变化</th><th>妈妈变化</th><th>完整度</th><th>最后更新</th>
              <th class="action-heading"><span class="action-key action-key--large" data-testid="content-action-key"><i class="baby">宝宝操作</i><i class="mom">妈妈操作</i></span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.day" data-testid="pregnancy-day-row">
              <td class="day-cell"><b>孕20周+{{ row.day }}天</b><small>第 {{ row.day + 1 }} 天</small></td>
              <td v-for="slot in [row.baby, row.mom]" :key="slot?.slotCode" data-testid="content-slot">
                <div class="slot-cell">
                  <StatusTag :status="slot?.status ?? null" />
                  <span
                    class="slot-title-viewport"
                    :title="slot?.title ?? '尚未建立内容'"
                    @mouseenter="startTitleScroll"
                    @mouseleave="stopTitleScroll"
                  ><small class="slot-title">{{ slot?.title ?? '尚未建立内容' }}</small></span>
                </div>
              </td>
              <td>
                <div class="completeness-cell">
                  <span class="completeness"><i :style="{ width: `${([row.baby, row.mom].filter((item) => item?.contentId).length / 2) * 100}%` }"></i></span>
                  <b>{{ [row.baby, row.mom].filter((item) => item?.contentId).length * 50 }}%</b>
                </div>
              </td>
              <td class="update-cell">{{ latestUpdate(row) }}</td>
              <td>
                <div class="row-actions">
                  <ops-button
                    v-for="slot in [row.baby, row.mom]"
                    :key="slot?.slotCode"
                    variant="outline"
                    :tone="slot?.contentTypeCode === 'BABY_CHANGE' ? 'baby' : 'mom'"
                    :data-slot-code="slot?.slotCode"
                    :title="`${slot?.contentTypeLabel ?? ''} · ${actionLabel(slot!)}`"
                    :disabled="slot?.status === 'PUBLISHED' && session.canEdit && creatingRevision"
                    @click="slot && act(slot)"
                  >
                    <template #icon><chart-icon v-if="slot?.status === 'PUBLISHED'" /><edit1-icon v-else /></template>
                    {{ slot && actionLabel(slot) }}
                  </ops-button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="revisionError" class="empty-panel" role="alert" data-testid="content-list-error">{{ revisionError }}</div>
      <div v-if="loading" class="loading-panel" role="status">正在加载内容槽位…</div>
      <div v-else-if="rows.length === 0" class="empty-panel">没有符合当前筛选条件的内容槽位，请调整筛选条件。</div>
      <footer v-else class="table-footer"><span>当前显示 {{ rows.length }} / 7 个孕周日</span><span>每个孕周日包含 2 个内容槽位</span></footer>
    </section>
  </section>
</template>

<style scoped>
.daily-content-list {
  width: 100%;
  min-width: 0;
  display: grid;
  gap: 18px;
  color: #2b2226;
  font-family: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
}

.page-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 20px;
  padding: 2px 2px 4px;
}

.content-heading { min-width: 0; }
.content-breadcrumb { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; color: #8b797f; font-size: 14px; }
.content-breadcrumb i { color: #c5a9ad; font-style: normal; }
.content-breadcrumb strong { color: #93203a; font-weight: 700; }
.content-heading h1 { margin: 0; color: #24191a; font-size: clamp(27px, 1.9vw, 33px); font-weight: 750; line-height: 1.22; letter-spacing: -.025em; }
.content-heading > p:last-child { margin: 7px 0 0; color: #79686f; font-size: 15px; line-height: 1.55; }

.create-button {
  justify-self: end;
}

.depth-card {
  border: 1px solid rgba(255, 255, 255, .94);
  background: linear-gradient(145deg, rgba(255,255,255,.79), rgba(255,247,250,.62));
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.98),
    inset 0 -1px 0 rgba(147,32,58,.06),
    0 2px 4px rgba(77,48,63,.06),
    0 12px 30px rgba(91,61,82,.095),
    0 24px 50px rgba(115,74,103,.055);
  backdrop-filter: blur(22px) saturate(138%);
  transform: translateZ(0);
  transition: border-color .22s ease, box-shadow .22s ease, transform .22s ease;
}

.depth-card:hover {
  border-color: rgba(179, 74, 96, .24);
  box-shadow:
    inset 0 1px 0 #fff,
    inset 0 -1px 0 rgba(147,32,58,.08),
    0 4px 8px rgba(77,48,63,.075),
    0 18px 38px rgba(91,61,82,.13),
    0 30px 58px rgba(115,74,103,.07);
  transform: translateY(-2px);
}

.filter-panel {
  display: grid;
  grid-template-columns: minmax(150px, .72fr) minmax(170px, .82fr) minmax(280px, 1.5fr) auto;
  align-items: end;
  gap: 14px;
  padding: 17px 18px;
  border-radius: 16px;
}

.filter-field { min-width: 0; display: grid; gap: 6px; }
.filter-field > span:first-child { color: #806d74; font-size: 12px; font-weight: 700; letter-spacing: .05em; }
.list-search { --ops-search-height: 42px; }
.missing-filter { min-height: 42px; align-self: end; padding: 0 7px 0 3px; white-space: nowrap; }

.summary-strip { min-width: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); margin: 0; padding: 0; overflow: hidden; border-radius: 16px; }
.summary-item { position: relative; min-width: 0; min-height: 72px; display: flex; align-items: center; justify-content: center; gap: 11px; padding: 11px 14px; isolation: isolate; transition: color .2s ease, background .2s ease, box-shadow .2s ease; }
.summary-item + .summary-item { border-left: 1px solid rgba(220,205,211,.7); }
.summary-item::after { content: ''; position: absolute; inset: auto 22% 0; height: 3px; border-radius: 999px; background: #cdb9be; transition: inset .2s ease, box-shadow .2s ease; }
.summary-item dt { color: #78656c; font-size: 13px; font-weight: 680; }
.summary-item dd { margin: 0; color: #2d2226; font-size: 24px; font-weight: 750; line-height: 1; }
.summary-item > button { position: absolute; inset: 0; z-index: 2; border: 0; background: transparent; cursor: pointer; }
.summary-item:has(> button):hover { z-index: 1; background: rgba(147,32,58,.075); box-shadow: inset 0 0 0 1px rgba(147,32,58,.15), 0 10px 24px rgba(147,32,58,.1); }
.summary-item:has(> button):hover::after,
.summary-item.active::after { inset-inline: 10%; box-shadow: 0 -2px 10px currentColor; }
.summary-item.active { background: linear-gradient(145deg, rgba(255,255,255,.92), rgba(147,32,58,.09)); box-shadow: inset 0 0 0 2px rgba(147,32,58,.18), 0 11px 28px rgba(147,32,58,.13); }
.summary-item > button:focus-visible { outline: 3px solid rgba(147,32,58,.25); outline-offset: -4px; border-radius: 12px; }
.summary-item.published::after { background: #56a17d; }
.summary-item.pending::after { background: #d39c31; }
.summary-item.missing::after { background: #c23d4c; }
.summary-item.missing dd { color: #a52138; }

.table-card { position: relative; min-width: 0; overflow: hidden; border-radius: 17px; }
.table-heading { min-height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 13px 18px; border-bottom: 1px solid rgba(220, 205, 211, .74); }
.table-heading h2 { margin: 0; color: #2c2025; font-size: 18px; font-weight: 730; }
.table-heading p { margin: 4px 0 0; color: #8b737b; font-size: 12px; }
.table-heading > span { flex: 0 0 auto; padding: 7px 12px; border: 1px solid #e1c9cb; border-radius: 999px; background: rgba(255,242,242,.86); color: #93203a; font-size: 13px; font-weight: 750; box-shadow: inset 0 1px 0 #fff, 0 5px 14px rgba(147,32,58,.08); }
.table-scroll { width: 100%; min-width: 0; overflow-x: auto; overscroll-behavior-inline: contain; }
.table-scroll table { width: 100%; min-width: 1080px; border-collapse: collapse; table-layout: fixed; }
.table-scroll th,
.table-scroll td { padding: 11px 13px; border-bottom: 1px solid rgba(229, 216, 220, .8); text-align: left; vertical-align: middle; }
.table-scroll th { padding: 9px 13px; border-bottom: 1px solid rgba(229,216,220,.8); background: rgba(250,248,249,.82); color: #66525a; font-size: 13px; font-weight: 700; text-align: left; vertical-align: middle; white-space: nowrap; }
.table-scroll th:nth-child(1) { width: 140px; }
.table-scroll th:nth-child(2),
.table-scroll th:nth-child(3) { width: 215px; }
.table-scroll th:nth-child(4) { width: 132px; }
.table-scroll th:nth-child(5) { width: 116px; }
.table-scroll th:nth-child(6) { width: 230px; }
.table-scroll tbody tr { transition: background .18s ease, box-shadow .18s ease; }
.table-scroll tbody tr:nth-child(even) { background: rgba(252, 249, 250, .55); }
.table-scroll tbody tr:hover { background: rgba(255,235,241,.82); box-shadow: inset 4px 0 0 rgba(147,32,58,.65); }
.table-scroll tbody tr:last-child td { border-bottom: 0; }
.day-cell b,
.day-cell small { display: block; }
.day-cell b { color: #36282d; font-size: 15px; white-space: nowrap; }
.day-cell small { margin-top: 3px; color: #9a858b; font-size: 11px; }
.slot-cell { min-width: 0; display: grid; gap: 4px; }
.slot-title-viewport { width: 100%; max-width: 187px; min-width: 0; display: block; overflow: hidden; }
.slot-title { --slot-title-shift: 0px; --slot-title-duration: 1.3s; width: max-content; max-width: none; display: block; overflow: visible; color: #776269; font-size: 13px; line-height: 1.35; white-space: nowrap; text-overflow: clip; transform: translateX(0); transition: transform var(--slot-title-duration) linear; will-change: transform; }
.slot-title-viewport.is-scrolling .slot-title { transform: translateX(var(--slot-title-shift)); }
.slot-cell :deep(.status-tag) { padding: 4px 9px; border-radius: 6px; font-size: 12px; }
.completeness-cell { display: flex; align-items: center; gap: 8px; }
.completeness { width: 65px; height: 7px; flex: 0 0 auto; overflow: hidden; border-radius: 999px; background: #eadcdf; }
.completeness i { display: block; height: 100%; border-radius: inherit; background: #4f9a75; }
.completeness-cell b { color: #6f5a60; font-size: 13px; }
.update-cell { color: #7c676e; font-size: 13px; white-space: nowrap; }
.action-heading { white-space: normal !important; }
.action-key { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 0; }
.action-key i { padding: 4px 6px; border-radius: 999px; font-size: 12px; font-style: normal; font-weight: 700; line-height: 1.25; text-align: center; }
.action-key .baby { background: rgba(53,120,168,.12); color: #28648e; }
.action-key .mom { background: rgba(178,73,103,.12); color: #a13d5a; }
.row-actions { display: grid; grid-template-columns: repeat(2, minmax(82px, 1fr)); gap: 7px; }
.row-actions :deep(.ops-button) { min-width: 0; min-height: 34px; padding-inline: 8px; font-size: 13px; white-space: nowrap; }
.loading-panel,
.empty-panel { min-height: 200px; display: grid; place-items: center; padding: 24px; color: #806970; font-size: 15px; text-align: center; }
.loading-panel { position: absolute; inset: 74px 0 0; z-index: 1; background: rgba(255, 248, 247, .86); backdrop-filter: blur(5px); }
.table-footer { min-height: 46px; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0 18px; border-top: 1px solid rgba(222, 205, 211, .72); color: #806a71; font-size: 12px; }

@media (max-width: 1260px) {
  .filter-panel { grid-template-columns: repeat(2, minmax(160px, 1fr)); }
  .search-field { grid-column: span 2; }
  .missing-filter { justify-self: start; }
}

@media (max-width: 900px) {
  .page-header { grid-template-columns: minmax(0, 1fr); }
  .create-button { justify-self: start; }
  .filter-panel { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .search-field { grid-column: span 2; }
  .summary-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .summary-item:nth-child(4) { border-left: 0; border-top: 1px solid rgba(220,205,211,.7); }
  .summary-item:nth-child(5) { border-top: 1px solid rgba(220,205,211,.7); }
}

@media (max-width: 620px) {
  .page-header { gap: 16px; }
  .content-heading h1 { font-size: 26px; }
  .content-breadcrumb { flex-wrap: wrap; }
  .create-button { width: 100%; justify-self: stretch; }
  .filter-panel { grid-template-columns: minmax(0, 1fr); padding: 14px; }
  .search-field { grid-column: auto; }
  .summary-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .summary-item { min-height: 58px; }
  .summary-item:nth-child(3),
  .summary-item:nth-child(5) { border-left: 0; }
  .summary-item:nth-child(n+3) { border-top: 1px solid rgba(220,205,211,.7); }
  .table-heading { align-items: flex-start; }
  .table-heading p { max-width: 230px; line-height: 1.5; }
  .table-footer { align-items: flex-start; flex-direction: column; justify-content: center; padding-block: 12px; }
}

@media (prefers-reduced-motion: reduce) {
  .depth-card,
  .summary-item,
  .table-scroll tbody tr,
  .slot-title { transition: none; }
  .depth-card:hover { transform: none; }
}
</style>
