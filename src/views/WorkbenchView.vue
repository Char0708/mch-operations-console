<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  AddIcon,
  ArrowRightIcon,
  ChartIcon,
  CheckCircleIcon,
  ErrorCircleIcon,
  FileIcon,
  TaskChecked1Icon,
  TimeIcon,
} from 'tdesign-icons-vue-next'
import { opsApi } from '../services/api'
import type { Workbench } from '../services/contracts'
import { useSessionStore } from '../stores/session'

const data = ref<Workbench | null>(null)
const loading = ref(true)
const error = ref('')
const router = useRouter()
const session = useSessionStore()
const activeSlots = computed(() => data.value ? data.value.totalSlots - data.value.missingCount : 0)

onMounted(async () => {
  try {
    data.value = await opsApi.workbench()
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '工作台加载失败。'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="workbench" data-testid="business-workbench">
    <header class="welcome-panel glass-panel">
      <div class="welcome-copy">
        <p class="eyebrow">内容运营中心</p>
        <h1>你好，欢迎回到业务工作台</h1>
        <p>当前聚焦每日变化内容，从缺口补齐、专业复核到正式发布，保持内容连续运转。</p>
      </div>
      <div class="coverage-summary" aria-label="当前内容覆盖摘要">
        <span class="coverage-label"><chart-icon /> 当前内容覆盖</span>
        <div><strong>{{ data?.coveragePercent ?? 0 }}%</strong><small>{{ activeSlots }}/{{ data?.totalSlots ?? 14 }} 个槽位</small></div>
        <span class="coverage-track"><i :style="{ width: `${data?.coveragePercent ?? 0}%` }"></i></span>
      </div>
    </header>

    <div v-if="error" class="inline-alert" data-testid="workbench-error">
      <error-circle-icon />
      <span>{{ error }}</span>
    </div>

    <div class="metric-grid" data-testid="workbench-metrics">
      <article class="metric-card metric-glass-trial glass-panel depth-card coverage-card">
        <div class="metric-icon"><chart-icon /></div>
        <span>内容覆盖率</span>
        <b>{{ data?.coveragePercent ?? 0 }}%</b>
        <small>{{ activeSlots }}/{{ data?.totalSlots ?? 14 }} 个槽位已有内容</small>
      </article>
      <article class="metric-card metric-glass-trial glass-panel depth-card missing-card">
        <div class="metric-icon"><error-circle-icon /></div>
        <span>缺失内容</span>
        <b>{{ data?.missingCount ?? '—' }}</b>
        <small>需补齐的每日变化槽位</small>
      </article>
      <article class="metric-card metric-glass-trial glass-panel depth-card review-card">
        <div class="metric-icon"><task-checked1-icon /></div>
        <span>待复核</span>
        <b>{{ data?.pendingReviewCount ?? '—' }}</b>
        <small>等待专业复核</small>
      </article>
      <article class="metric-card metric-glass-trial glass-panel depth-card publish-card">
        <div class="metric-icon"><time-icon /></div>
        <span>待发布</span>
        <b>{{ data?.pendingPublishCount ?? '—' }}</b>
        <small>已通过复核</small>
      </article>
      <article class="metric-card metric-glass-trial glass-panel depth-card published-card">
        <div class="metric-icon"><check-circle-icon /></div>
        <span>已发布</span>
        <b>{{ data?.publishedCount ?? '—' }}</b>
        <small>当前正式内容</small>
      </article>
    </div>

    <div v-if="loading" class="loading-panel" data-testid="workbench-loading">
      <span class="loading-dot"></span>
      正在加载业务汇总…
    </div>

    <section class="quick-strip glass-panel depth-card" data-testid="workbench-overview-strip">
      <div class="strip-heading"><span>快捷入口</span><small>按当前角色显示可用操作</small></div>
      <div class="quick-grid" data-testid="workbench-quick-actions">
        <button class="reference-click-card" data-testid="quick-contents" @click="router.push('/contents')"><span><file-icon /></span><b>每日变化</b><small>管理内容槽位</small></button>
        <button v-if="session.canEdit" class="reference-click-card" data-testid="quick-create" @click="router.push('/contents/new')"><span><add-icon /></span><b>新建内容</b><small>创建内容草稿</small></button>
        <button class="reference-click-card" data-testid="quick-reviews" @click="router.push('/contents?status=IN_REVIEW')"><span><task-checked1-icon /></span><b>复核队列</b><small>查看待复核内容</small></button>
        <button class="reference-click-card" data-testid="quick-published" @click="router.push('/contents?status=PUBLISHED')"><span><check-circle-icon /></span><b>已发布内容</b><small>查看正式内容</small></button>
      </div>
    </section>

    <div class="workbench-grid">
      <section class="surface-card glass-panel depth-card todo-panel" data-testid="workbench-todos">
        <div class="section-title">
          <div><span>需要处理</span><h2>我的待办</h2></div>
          <button class="text-button" data-testid="todo-all" @click="router.push('/contents')">查看全部 <arrow-right-icon /></button>
        </div>
        <div class="todo-list">
          <button class="todo-row" data-testid="todo-review" @click="router.push('/contents?status=IN_REVIEW')">
            <span class="todo-icon review"><task-checked1-icon /></span>
            <span><b>处理待复核内容</b><small>{{ data?.pendingReviewCount ?? 0 }} 项内容等待业务处理</small></span>
            <strong>去处理 <arrow-right-icon /></strong>
          </button>
          <button class="todo-row" data-testid="todo-missing" @click="router.push('/contents?missing=true')">
            <span class="todo-icon missing"><error-circle-icon /></span>
            <span><b>补齐内容缺口</b><small>{{ data?.missingCount ?? 0 }} 个槽位尚未建立内容</small></span>
            <strong>去处理 <arrow-right-icon /></strong>
          </button>
          <button class="todo-row" data-testid="todo-publish" @click="router.push('/contents?status=APPROVED')">
            <span class="todo-icon success"><time-icon /></span>
            <span><b>完成待发布事项</b><small>{{ data?.pendingPublishCount ?? 0 }} 项内容已经通过复核</small></span>
            <strong>去处理 <arrow-right-icon /></strong>
          </button>
        </div>
      </section>

      <aside class="side-stack">
      <section class="surface-card glass-panel depth-card workflow-panel" data-testid="workbench-flow">
        <div class="section-title"><div><span>内容运行</span><h2>当前业务流</h2></div></div>
        <div class="flow-list">
          <article><span class="flow-dot draft"><file-icon /></span><div><b>草稿准备</b><small>{{ data?.draftCount ?? 0 }} 项正在编辑</small></div></article>
          <article><span class="flow-dot review"><task-checked1-icon /></span><div><b>专业复核</b><small>{{ data?.pendingReviewCount ?? 0 }} 项等待处理</small></div></article>
          <article><span class="flow-dot success"><check-circle-icon /></span><div><b>正式发布</b><small>{{ data?.publishedCount ?? 0 }} 项当前有效</small></div></article>
        </div>
      </section>

      <section class="surface-card glass-panel depth-card signal-panel" data-testid="workbench-focus">
        <div class="section-title"><div><span>运营提醒</span><h2>业务关注</h2></div></div>
        <div class="focus-list">
          <article>
            <span class="focus-index">01</span>
            <div><b>优先补齐缺失槽位</b><p>孕20周每日变化仍有 {{ data?.missingCount ?? 0 }} 个内容槽位未建立。</p></div>
          </article>
          <article>
            <span class="focus-index">02</span>
            <div><b>保持状态连续</b><p>草稿提交后由不同运营账户完成复核与发布。</p></div>
          </article>
        </div>
      </section>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.workbench {
  --workbench-primary: #93203a;
  --workbench-primary-hover: #76172d;
  --workbench-glass: rgba(255, 255, 255, .7);
  --workbench-glass-stroke: rgba(255, 255, 255, .4);
  --workbench-glass-highlight: rgba(255, 255, 255, .88);
  --workbench-success: #22c55e;
  --workbench-warning: #f59e0b;
  --workbench-error: #ef4444;
  --workbench-elevation: 0 10px 30px rgba(0, 0, 0, .05);
  width: 100%;
  min-width: 0;
  color: #24191a;
  font-family: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
}

.glass-panel,
.inline-alert,
.loading-panel {
  border: 1px solid rgba(255, 255, 255, .76);
  background: rgba(255, 255, 255, .66);
  box-shadow: 0 8px 30px rgba(147, 32, 58, .055);
  backdrop-filter: blur(16px) saturate(112%);
}

.welcome-panel {
  min-height: 136px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(24px, 3vw, 54px);
  padding: clamp(22px, 2.1vw, 34px);
  border-radius: 24px;
}

.eyebrow,
.section-title span {
  margin: 0 0 7px;
  color: #93203a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .08em;
}

.welcome-panel h1 {
  margin: 0;
  color: #93203a;
  font-size: clamp(24px, 2.1vw, 34px);
  font-weight: 650;
  line-height: 1.22;
  letter-spacing: -.02em;
}

.welcome-copy { min-width: 0; }
.welcome-copy > p:last-child {
  max-width: 760px;
  margin: 10px 0 0;
  color: #735e65;
  font-size: 13px;
  line-height: 1.65;
}

.coverage-summary {
  flex: 0 0 clamp(210px, 22vw, 300px);
  display: grid;
  gap: 10px;
  padding: 16px 18px;
  border: 1px solid rgba(222, 191, 193, .65);
  border-radius: 16px;
  background: rgba(255, 248, 247, .78);
}

.coverage-label { display: flex; align-items: center; gap: 7px; color: #6f595e; font-size: 11px; font-weight: 650; }
.coverage-label :deep(svg) { width: 15px; height: 15px; color: #93203a; }
.coverage-summary > div { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.coverage-summary strong { color: #24191a; font-size: 30px; font-weight: 650; }
.coverage-summary small { color: #826c71; font-size: 10px; }
.coverage-track { height: 6px; overflow: hidden; border-radius: 999px; background: #f3ddde; }
.coverage-track i { display: block; height: 100%; border-radius: inherit; background: #7bda9b; }

.inline-alert,
.loading-panel {
  min-height: 48px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding: 0 16px;
  border-radius: 13px;
  background: rgba(255, 244, 244, .86);
  color: #93203a;
  font-size: 12px;
  font-weight: 700;
}

.inline-alert :deep(svg) { flex: 0 0 auto; }

.metric-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: clamp(10px, 1.05vw, 16px);
  margin-top: clamp(16px, 1.5vw, 24px);
}

.metric-card {
  position: relative;
  min-width: 0;
  min-height: 120px;
  display: flex;
  flex-direction: column;
  padding: 15px 16px;
  overflow: hidden;
  border-color: var(--workbench-glass-stroke);
  border-radius: 12px;
  transform: translateZ(0);
  transition: transform .22s cubic-bezier(.2,.8,.2,1), border-color .22s ease, box-shadow .22s ease, background .22s ease;
}

.metric-glass-trial {
  background: linear-gradient(145deg, rgba(255,255,255,.86), var(--workbench-glass));
  box-shadow: inset 0 1px 0 var(--workbench-glass-highlight), var(--workbench-elevation), 0 16px 34px rgba(82,75,165,.07);
  backdrop-filter: blur(20px) saturate(120%);
}

.metric-card:hover { transform: translateY(-4px) scale(1.006); border-color: rgba(147,32,58,.48); background: linear-gradient(145deg, rgba(255,255,255,.96), rgba(255,240,243,.86)); box-shadow: inset 0 1px 0 #fff, 0 18px 38px rgba(147,32,58,.17), 0 5px 12px rgba(55,31,42,.09); }

.metric-icon {
  position: absolute;
  top: 15px;
  right: 15px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: rgba(147,32,58,.08);
  color: #93203a;
}

.metric-icon :deep(svg) { width: 17px; height: 17px; }
.metric-card > span { padding-right: 40px; color: #665158; font-size: 13px; font-weight: 750; }
.metric-card > b { margin-top: 13px; color: #24191a; font-size: clamp(25px, 1.9vw, 32px); font-weight: 620; line-height: 1; }
.metric-card > small { margin-top: 8px; color: #765f67; font-size: 12px; white-space: nowrap; }
.missing-card > b { color: #a52138; }
.review-card .metric-icon { background: rgba(255,178,186,.2); }
.publish-card .metric-icon { background: rgba(211,156,49,.11); color: #9b6c10; }
.published-card .metric-icon { background: rgba(74,158,116,.11); color: #3a875f; }

.loading-panel {
  margin-top: 14px;
  background: rgba(255,255,255,.72);
  color: #735e65;
}

.loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #93203a;
  box-shadow: 0 0 0 5px rgba(147,32,58,.1);
}

.quick-strip {
  display: grid;
  grid-template-columns: minmax(130px, .34fr) minmax(0, 1.66fr);
  align-items: center;
  gap: 16px;
  margin-top: clamp(16px, 1.5vw, 24px);
  padding: 12px 16px;
  border-color: rgba(222,191,193,.52);
  border-radius: 18px;
}

.strip-heading { display: grid; gap: 3px; padding-left: 3px; }
.strip-heading span { color: #34262a; font-size: 14px; font-weight: 700; }
.strip-heading small { color: #806b72; font-size: 11px; }

.workbench-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.72fr) minmax(280px, .82fr);
  gap: clamp(16px, 1.5vw, 24px);
  margin-top: clamp(16px, 1.5vw, 24px);
  align-items: start;
}

.surface-card {
  min-width: 0;
  border-color: rgba(222,191,193,.54);
  border-radius: 20px;
}

.depth-card {
  position: relative;
  border-color: rgba(147,32,58,.2);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.96),
    inset 0 -1px 0 rgba(147,32,58,.06),
    0 16px 34px rgba(73,43,57,.1),
    0 5px 12px rgba(147,32,58,.07);
}

.side-stack { min-width: 0; display: grid; align-content: start; gap: clamp(16px, 1.5vw, 24px); }

.section-title {
  min-height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(222,191,193,.65);
}

.section-title span { display: block; margin-bottom: 4px; color: #9d777f; font-size: 12px; }
.section-title h2 { margin: 0; color: #2c2025; font-size: 18px; font-weight: 650; }
.text-button { display: inline-flex; align-items: center; gap: 5px; padding: 7px 9px; border-radius: 9px; color: #93203a; font-size: 12px; font-weight: 750; }
.text-button:hover { background: rgba(147,32,58,.13); color: #76172d; box-shadow: 0 5px 12px rgba(147,32,58,.12); }
.text-button :deep(svg) { width: 13px; }

.todo-list { padding: 7px 16px 12px; }
.todo-row {
  width: 100%;
  min-width: 0;
  min-height: 74px;
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr) auto;
  align-items: center;
  gap: 13px;
  margin: 3px 0;
  padding: 10px 9px;
  border: 1px solid transparent;
  border-bottom-color: rgba(229,210,212,.72);
  color: #3a2a30;
  text-align: left;
  transition: background .18s ease, transform .18s ease, border-color .18s ease, box-shadow .18s ease;
}

.todo-row:last-child { border-bottom: 0; }
.todo-row:hover { border-color: rgba(147,32,58,.38); border-radius: 13px; background: rgba(255,238,241,.9); box-shadow: 0 10px 22px rgba(147,32,58,.14); transform: translateY(-2px) translateX(3px); }
.todo-row:active { transform: translateY(1px) scale(.99); box-shadow: 0 4px 10px rgba(147,32,58,.1); }
.todo-icon { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 13px; background: rgba(147,32,58,.09); color: #93203a; }
.todo-icon.missing { background: rgba(185,46,70,.1); color: #aa253d; }
.todo-icon.success { background: rgba(74,158,116,.11); color: #3f8c68; }
.todo-icon :deep(svg) { width: 19px; height: 19px; }
.todo-row b,
.todo-row small { display: block; }
.todo-row b { font-size: 14px; }
.todo-row small { margin-top: 4px; color: #806b72; font-size: 12px; }
.todo-row strong { display: flex; align-items: center; gap: 4px; color: #93203a; font-size: 12px; white-space: nowrap; }
.todo-row strong :deep(svg) { width: 12px; }

.workflow-panel { overflow: hidden; }
.flow-list { position: relative; display: grid; gap: 0; padding: 8px 18px 14px; }
.flow-list::before { content: ''; position: absolute; left: 36px; top: 30px; bottom: 34px; width: 1px; background: #debfc1; }
.flow-list article { position: relative; display: grid; grid-template-columns: 36px minmax(0,1fr); align-items: center; gap: 12px; padding: 10px 0; }
.flow-dot { z-index: 1; width: 36px; height: 36px; display: grid; place-items: center; border: 1px solid #debfc1; border-radius: 12px; background: rgba(255,255,255,.92); color: #93203a; }
.flow-dot.success { color: #327b58; }
.flow-dot :deep(svg) { width: 16px; height: 16px; }
.flow-list b,
.flow-list small { display: block; }
.flow-list b { color: #38292d; font-size: 13px; }
.flow-list small { margin-top: 4px; color: #806b72; font-size: 11px; }

.signal-panel { overflow: hidden; border-color: rgba(255,178,186,.58); background: rgba(255,249,249,.7); }
.focus-list { padding: 4px 18px 12px; }
.focus-list article { display: grid; grid-template-columns: 30px minmax(0,1fr); gap: 11px; padding: 12px 0; border-bottom: 1px solid rgba(222,191,193,.58); }
.focus-list article:last-child { border-bottom: 0; }
.focus-index { color: #93203a; font-size: 12px; font-weight: 700; }
.focus-list b { color: #38292d; font-size: 13px; }
.focus-list p { margin: 5px 0 0; color: #765f67; font-size: 11px; line-height: 1.55; }

.quick-grid { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 10px; }
.quick-grid button { min-width: 0; min-height: 64px; display: grid; grid-template-columns: 38px minmax(0,1fr); grid-template-rows: auto auto; align-items: center; column-gap: 10px; padding: 8px 10px; border: 1px solid rgba(147,32,58,.42); border-radius: 13px; background: linear-gradient(145deg, rgba(255,255,255,.88), rgba(255,244,246,.72)); color: #38292e; text-align: left; box-shadow: inset 0 1px 0 rgba(255,255,255,.98), 0 7px 15px rgba(147,32,58,.09); transform: translateZ(0); transition: border-color .22s ease, background .22s ease, transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s ease, color .22s ease; }
.quick-grid button:hover { z-index: 1; border-color: #93203a; background: linear-gradient(145deg, #fff, rgba(255,229,234,.96)); color: #76172d; box-shadow: inset 0 1px 0 #fff, 0 16px 30px rgba(147,32,58,.24), 0 5px 10px rgba(60,34,45,.12); transform: translateY(-4px) scale(1.012); }
.quick-grid button:active { transform: translateY(1px) scale(.98); box-shadow: inset 0 2px 5px rgba(147,32,58,.12), 0 4px 9px rgba(147,32,58,.12); }
.quick-grid button > span { grid-row: 1 / 3; width: 38px; height: 38px; display: grid; place-items: center; border: 1px solid rgba(222,191,193,.58); border-radius: 12px; background: rgba(255,255,255,.82); color: #93203a; }
.quick-grid button > span :deep(svg) { width: 18px; height: 18px; }
.quick-grid b { min-width: 0; overflow: hidden; font-size: 13px; white-space: nowrap; text-overflow: ellipsis; }
.quick-grid small { min-width: 0; overflow: hidden; color: #806b72; font-size: 11px; white-space: nowrap; text-overflow: ellipsis; }

button { border: 0; background: transparent; font: inherit; cursor: pointer; }
button:focus-visible { outline: 3px solid rgba(147,32,58,.22); outline-offset: 2px; }

@media (max-width: 1250px) {
  .metric-grid { grid-template-columns: repeat(3, minmax(0,1fr)); }
  .quick-strip { grid-template-columns: minmax(0,1fr); }
  .workbench-grid { grid-template-columns: minmax(0,1.4fr) minmax(260px,.8fr); }
}

@media (max-width: 940px) {
  .welcome-panel { align-items: stretch; }
  .coverage-summary { flex-basis: 185px; }
  .metric-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .workbench-grid { grid-template-columns: minmax(0,1fr); }
  .quick-grid { grid-template-columns: repeat(4, minmax(0,1fr)); }
}

@media (max-width: 680px) {
  .welcome-panel { min-height: 0; display: grid; padding: 21px; border-radius: 19px; }
  .coverage-summary { width: 100%; }
  .metric-grid { grid-template-columns: minmax(0,1fr); }
  .metric-card { min-height: 124px; }
  .quick-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .todo-row { grid-template-columns: 42px minmax(0,1fr); }
  .todo-row strong { grid-column: 2; }
}

@media (max-width: 430px) {
  .quick-grid { grid-template-columns: minmax(0,1fr); }
  .section-title { padding-inline: 16px; }
  .todo-list { padding-inline: 10px; }
}

@media (prefers-reduced-motion: reduce) {
  .metric-card,
  .todo-row,
  .quick-grid button { transition: none; }

  .metric-card:hover,
  .todo-row:hover,
  .todo-row:active,
  .quick-grid button:hover,
  .quick-grid button:active { transform: none; }
}
</style>
